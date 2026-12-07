import type {
    DataSource,
    EntityManager,
    EntitySchema,
    FindOptionsWhere,
    ObjectLiteral
} from "typeorm";
import type { DatabaseSeedData } from "../DatabaseModels.ts";
import {
    CHARACTER_SCHEMA,
    CHARACTER_SKILL_SCHEMA,
    CHARACTER_SLOT_SCHEMA,
    ITEM_INSTANCE_SCHEMA
} from "../schemas/characters.ts";
import {
    CLASS_SCHEMA,
    CLASS_SKILL_SCHEMA,
    ITEM_TEMPLATE_SCHEMA,
    ITEM_SKILL_SCHEMA,
    LEVEL_THRESHOLD_SCHEMA,
    SKILL_SCHEMA,
    SLOT_TEMPLATE_SCHEMA
} from "../schemas/definitions.ts";
import { GAME_SEED } from "./gameSeed.ts";
import { SeedValidator } from "./SeedValidator.ts";

/** Insert missing sample data atomically, retaining existing definitions and progress. */
export class DatabaseSeeder {
    public async run(dataSource: DataSource, data: DatabaseSeedData = GAME_SEED): Promise<void> {
        new SeedValidator().validate(data);
        // A failed insert must roll back every new row from this seed run.
        await dataSource.transaction(async (manager) => {
            // Insert definitions before the assignments and instances that reference them.
            await this._insertMissing(manager, CLASS_SCHEMA, data.classes);
            await this._insertMissing(manager, SKILL_SCHEMA, data.skills);
            await this._insertMissing(manager, ITEM_TEMPLATE_SCHEMA, data.itemTemplates);
            await this._insertMissing(manager, SLOT_TEMPLATE_SCHEMA, data.slotTemplates);
            await this._insertMissing(manager, LEVEL_THRESHOLD_SCHEMA, data.levelThresholds);
            await this._insertMissing(manager, CLASS_SKILL_SCHEMA, data.classSkills);
            await this._insertMissing(manager, ITEM_SKILL_SCHEMA, data.itemSkills);
            await this._insertMissing(manager, CHARACTER_SCHEMA, data.characters);
            await this._insertMissing(manager, CHARACTER_SLOT_SCHEMA, data.characterSlots);
            await this._insertMissing(manager, CHARACTER_SKILL_SCHEMA, data.characterSkills);
            await this._insertMissing(manager, ITEM_INSTANCE_SCHEMA, data.itemInstances);
        });
    }

    private async _insertMissing<T extends ObjectLiteral>(
        manager: EntityManager,
        schema: EntitySchema<T>,
        entries: readonly T[]
    ): Promise<void> {
        const REPOSITORY = manager.getRepository(schema);
        for (const ENTRY of entries) {
            // Read simple or composite primary keys directly from the schema metadata.
            const KEY = REPOSITORY.metadata.getEntityIdMap(ENTRY) as FindOptionsWhere<T>;
            if (!(await REPOSITORY.existsBy(KEY))) {
                // Preserve existing definitions, equipment and player progress on reruns.
                await REPOSITORY.save(ENTRY);
            }
        }
    }
}
