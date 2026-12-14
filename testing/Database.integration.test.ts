import { afterAll, beforeAll, describe, expect, test } from "@jest/globals";
import type { DataSource } from "typeorm";
import { createDatabaseDataSource } from "../src/backend/database/dataSource.ts";
import {
    CHARACTER_SCHEMA,
    ITEM_INSTANCE_SCHEMA
} from "../src/backend/database/schemas/characters.ts";
import {
    CLASS_SCHEMA,
    CLASS_SKILL_SCHEMA,
    LEVEL_THRESHOLD_SCHEMA,
    SKILL_SCHEMA
} from "../src/backend/database/schemas/definitions.ts";
import { DatabaseSeeder } from "../src/backend/database/seeds/DatabaseSeeder.ts";
import { GAME_SEED } from "../src/backend/database/seeds/gameSeed.ts";

// The separate Jest configuration only runs this suite on an explicit test command.
describe("MariaDB migrations and seeds", () => {
    let dataSource: DataSource;
    let ownsSchema = false;

    beforeAll(async () => {
        const DATABASE = process.env.TEST_DATABASE_NAME;
        if (
            !DATABASE ||
            !/^[a-zA-Z0-9_]+_test$/.test(DATABASE) ||
            DATABASE.toLowerCase() === process.env.MYSQL_DATABASE?.toLowerCase()
        ) {
            throw new Error("TEST_DATABASE_NAME must end in _test and differ from MYSQL_DATABASE");
        }
        dataSource = createDatabaseDataSource({ ...process.env, MYSQL_DATABASE: DATABASE });
        await dataSource.initialize();
        const TABLES: unknown[] = await dataSource.query(
            "SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA = ?",
            [DATABASE]
        );
        if (TABLES.length !== 0) {
            throw new Error("integration tests require an empty test database");
        }
        ownsSchema = true;
        expect(await dataSource.runMigrations()).toHaveLength(2);
        expect(await dataSource.runMigrations()).toHaveLength(0);
        await new DatabaseSeeder().run(dataSource);
    }, 30000);

    afterAll(async () => {
        if (dataSource?.isInitialized) {
            try {
                if (ownsSchema) {
                    // This clears only the dedicated database verified as empty above.
                    await dataSource.dropDatabase();
                }
            } finally {
                await dataSource.destroy();
            }
        }
    });

    test("TypeORM reads a character with class, slots, items and equipment skills", async () => {
        const CHARACTER = await dataSource.getRepository(CHARACTER_SCHEMA).findOneOrFail({
            where: { id: "example-mage" },
            relations: {
                classDefinition: true,
                slots: { template: true },
                items: { template: { skills: { skill: true } } },
                skills: { skill: true }
            }
        });
        expect(CHARACTER.classDefinition?.id).toBe("mage");
        expect(CHARACTER.experience).toBe(0);
        expect(CHARACTER.slots).toHaveLength(3);
        expect(CHARACTER.items).toHaveLength(2);
        const STAFF = CHARACTER.items?.find((item) => item.slotId === "main-hand");
        expect(STAFF?.id).toBe("example-staff-1");
        expect(STAFF?.template?.strength).toBe(-1);
        expect(STAFF?.template?.skills?.[0].skill?.id).toBe("player-arcane-strike");
        expect(await dataSource.getRepository(CLASS_SKILL_SCHEMA).count()).toBe(4);
        expect(await dataSource.getRepository(SKILL_SCHEMA).count()).toBe(6);
        expect(
            await dataSource.getRepository(LEVEL_THRESHOLD_SCHEMA).find({ order: { level: "ASC" } })
        ).toEqual(GAME_SEED.levelThresholds);
    });

    test("The migrated tables match the TypeORM entity schemas", async () => {
        const CHANGES = await dataSource.driver.createSchemaBuilder().log();
        expect(CHANGES.upQueries.map((query) => query.query)).toEqual([]);
    });

    test("Repeating seeds retains progress and equipment without duplicate entries", async () => {
        const CHARACTERS = dataSource.getRepository(CHARACTER_SCHEMA);
        const ITEMS = dataSource.getRepository(ITEM_INSTANCE_SCHEMA);
        await CHARACTERS.update("example-warrior", { health: 3, experience: 150 });
        await ITEMS.update("example-sword-1", { slotId: "main-hand" });
        try {
            await new DatabaseSeeder().run(dataSource);
            await new DatabaseSeeder().run(dataSource);
            expect(await CHARACTERS.findOneByOrFail({ id: "example-warrior" })).toMatchObject({
                health: 3,
                experience: 150
            });
            expect(await ITEMS.findOneByOrFail({ id: "example-sword-1" })).toMatchObject({
                slotId: "main-hand"
            });
            expect(await CHARACTERS.count()).toBe(2);
            expect(await ITEMS.count()).toBe(4);
        } finally {
            await CHARACTERS.update("example-warrior", { health: 20, experience: 0 });
            await ITEMS.update("example-sword-1", { slotId: null });
        }
    });

    test("Foreign keys reject unknown owners, definitions and slots", async () => {
        const ITEMS = dataSource.getRepository(ITEM_INSTANCE_SCHEMA);
        await expect(
            ITEMS.insert({
                id: "missing-owner",
                itemTemplateId: "iron-sword",
                characterId: "missing",
                slotId: null
            })
        ).rejects.toThrow();
        await expect(
            ITEMS.insert({
                id: "missing-template",
                itemTemplateId: "missing",
                characterId: "example-warrior",
                slotId: null
            })
        ).rejects.toThrow();
        await expect(
            ITEMS.insert({
                id: "missing-slot",
                itemTemplateId: "iron-sword",
                characterId: "example-warrior",
                slotId: "missing"
            })
        ).rejects.toThrow();
        await dataSource.query(
            "DELETE FROM character_slots WHERE character_id = ? AND slot_id = ?",
            ["example-warrior", "off-hand"]
        );
        try {
            // The mage owns off-hand, but that must not allow the warrior to use it.
            await expect(
                ITEMS.insert({
                    id: "foreign-slot",
                    itemTemplateId: "iron-sword",
                    characterId: "example-warrior",
                    slotId: "off-hand"
                })
            ).rejects.toThrow();
        } finally {
            await dataSource.query(
                "INSERT INTO character_slots (character_id, slot_id) VALUES (?, ?)",
                ["example-warrior", "off-hand"]
            );
        }
    });

    test("One item per slot is enforced while multiple inventory items remain valid", async () => {
        const ITEMS = dataSource.getRepository(ITEM_INSTANCE_SCHEMA);
        await expect(ITEMS.update("example-hood-1", { slotId: "main-hand" })).rejects.toThrow();
        await expect(ITEMS.insert({ ...GAME_SEED.itemInstances[0] })).rejects.toThrow();
        expect(await ITEMS.countBy({ characterId: "example-warrior" })).toBe(2);
    });

    test.each([
        "UPDATE skills SET mana_cost = -1 WHERE id = 'mage-fireball'",
        "UPDATE skills SET crit_chance = 1.1 WHERE id = 'mage-fireball'",
        "UPDATE skills SET scope = '' WHERE id = 'mage-fireball'",
        "UPDATE player_characters SET health = max_health + 1 WHERE id = 'example-mage'",
        "UPDATE player_characters SET max_health = 0 WHERE id = 'example-mage'",
        "UPDATE player_characters SET strength = -1 WHERE id = 'example-mage'",
        "UPDATE player_characters SET experience = 9007199254740992 WHERE id = 'example-mage'",
        "UPDATE class_skills SET required_level = 0 WHERE class_id = 'mage'",
        "UPDATE classes SET name = '' WHERE id = 'mage'"
    ])("MariaDB rejects invalid values: %s", async (query) => {
        await expect(dataSource.query(query)).rejects.toThrow();
    });

    test("Experience is read as a safe number even at its maximum", async () => {
        const CHARACTERS = dataSource.getRepository(CHARACTER_SCHEMA);
        try {
            await CHARACTERS.update("example-warrior", { experience: Number.MAX_SAFE_INTEGER });
            expect((await CHARACTERS.findOneByOrFail({ id: "example-warrior" })).experience).toBe(
                Number.MAX_SAFE_INTEGER
            );
        } finally {
            await CHARACTERS.update("example-warrior", { experience: 0 });
        }
    });

    test("A database conflict rolls back every new seed entry", async () => {
        const ITEMS = dataSource.getRepository(ITEM_INSTANCE_SCHEMA);
        await ITEMS.insert({
            id: "blocking-item",
            itemTemplateId: "training-staff",
            characterId: "example-mage",
            slotId: "off-hand"
        });
        const DATA = structuredClone(GAME_SEED);
        DATA.classes.push({ ...DATA.classes[0], id: "rollback-class" });
        DATA.itemInstances.push({
            id: "rollback-item",
            itemTemplateId: "training-staff",
            characterId: "example-mage",
            slotId: "off-hand"
        });
        try {
            await expect(new DatabaseSeeder().run(dataSource, DATA)).rejects.toThrow();
            expect(
                await dataSource.getRepository(CLASS_SCHEMA).existsBy({ id: "rollback-class" })
            ).toBe(false);
            expect(await ITEMS.existsBy({ id: "rollback-item" })).toBe(false);
            expect(await ITEMS.existsBy({ id: "blocking-item" })).toBe(true);
        } finally {
            await ITEMS.delete("blocking-item");
        }
    });

    test("Threshold migration and reversal preserve character progress and equipment", async () => {
        const CHARACTERS = dataSource.getRepository(CHARACTER_SCHEMA);
        const THRESHOLDS = dataSource.getRepository(LEVEL_THRESHOLD_SCHEMA);
        await CHARACTERS.update("example-warrior", { experience: 150 });
        const BEFORE = await CHARACTERS.find({ order: { id: "ASC" } });
        const ITEMS = await dataSource
            .getRepository(ITEM_INSTANCE_SCHEMA)
            .find({ order: { id: "ASC" } });
        try {
            await dataSource.undoLastMigration();
            expect(await dataSource.showMigrations()).toBe(true);
            expect(await THRESHOLDS.find({ order: { level: "ASC" } })).toEqual([
                { level: 1, experience: 0 },
                { level: 2, experience: 100 },
                { level: 3, experience: 200 },
                { level: 4, experience: 300 }
            ]);
            expect(await CHARACTERS.find({ order: { id: "ASC" } })).toEqual(BEFORE);
            expect(await dataSource.runMigrations()).toHaveLength(1);
            expect(await THRESHOLDS.find({ order: { level: "ASC" } })).toEqual(
                GAME_SEED.levelThresholds
            );
            expect(await CHARACTERS.find({ order: { id: "ASC" } })).toEqual(BEFORE);
            expect(
                await dataSource.getRepository(ITEM_INSTANCE_SCHEMA).find({ order: { id: "ASC" } })
            ).toEqual(ITEMS);
            await new DatabaseSeeder().run(dataSource);
            expect(await CHARACTERS.find({ order: { id: "ASC" } })).toEqual(BEFORE);
            expect(await THRESHOLDS.count()).toBe(99);
        } finally {
            await dataSource.runMigrations();
            await CHARACTERS.update("example-warrior", { experience: 0 });
        }
    });

    test("The initial schema can still be reverted and applied again", async () => {
        await dataSource.undoLastMigration();
        await dataSource.undoLastMigration();
        expect(await dataSource.runMigrations()).toHaveLength(2);
        await new DatabaseSeeder().run(dataSource);
        expect(await dataSource.getRepository(CHARACTER_SCHEMA).count()).toBe(2);
    });
});
