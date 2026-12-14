import { expect, test } from "@jest/globals";
import { LEVEL_THRESHOLDS } from "../src/backend/entities/gameData.ts";
import type { DatabaseSeedData } from "../src/backend/database/DatabaseModels.ts";
import { GAME_SEED } from "../src/backend/database/seeds/gameSeed.ts";
import { SeedValidator } from "../src/backend/database/seeds/SeedValidator.ts";

test("Sample data matches the existing classes, level thresholds and skill scopes", () => {
    expect(() => new SeedValidator().validate(GAME_SEED)).not.toThrow();
    expect(GAME_SEED.classes.map((entry) => entry.id)).toEqual(["warrior", "mage"]);
    expect(GAME_SEED.levelThresholds.slice(1).map((entry) => entry.experience)).toEqual(
        LEVEL_THRESHOLDS
    );
    for (const CLASS of GAME_SEED.classes) {
        expect(GAME_SEED.classSkills.filter((entry) => entry.classId === CLASS.id)).toHaveLength(2);
    }
    expect(GAME_SEED.skills.filter((entry) => entry.scope === "player")).toHaveLength(2);
    expect(GAME_SEED.itemTemplates.some((entry) => entry.strength < 0)).toBe(true);
    expect(GAME_SEED.itemTemplates.some((entry) => entry.slotType === null)).toBe(true);
});

const INVALID_SEEDS: {
    description: string;
    message: string;
    change: (data: DatabaseSeedData) => void;
}[] = [
    {
        description: "duplicate IDs",
        message: 'classes[2].id: duplicate id "warrior"',
        change: (data) => data.classes.push(data.classes[0])
    },
    {
        description: "empty IDs",
        message: "classes[0].id: must be a non-empty string",
        change: (data) => {
            data.classes[0].id = " ";
        }
    },
    {
        description: "missing locale keys",
        message: "characters[example-warrior].name: must be a non-empty string",
        change: (data) => {
            data.characters[0].name = "";
        }
    },
    {
        description: "too long locale keys",
        message: "itemTemplates[iron-sword].description: must contain at most 191 characters",
        change: (data) => {
            data.itemTemplates[0].description = "a".repeat(192);
        }
    },
    {
        description: "negative base attributes",
        message: "classes[warrior].strength: must be at least 0",
        change: (data) => {
            data.classes[0].strength = -1;
        }
    },
    {
        description: "non-finite item modifiers",
        message: "itemTemplates[iron-sword].luck: must be a finite number",
        change: (data) => {
            data.itemTemplates[0].luck = Infinity;
        }
    },
    {
        description: "negative skill costs",
        message: "skills[warrior-slash].manaCost: must be at least 0",
        change: (data) => {
            data.skills[0] = { ...data.skills[0], manaCost: -1 };
        }
    },
    {
        description: "critical chances above one",
        message: "skills[warrior-slash].critChance: must not exceed 1",
        change: (data) => {
            data.skills[0] = { ...data.skills[0], critChance: 1.1 };
        }
    },
    {
        description: "unknown skill scopes",
        message: "skills[warrior-slash].scope: must be class, player or enemy",
        change: (data) => {
            Object.assign(data.skills[0], { scope: "unknown" });
        }
    },
    {
        description: "unknown damage attributes",
        message: "skills[warrior-slash].damageAttribute: unknown attribute",
        change: (data) => {
            Object.assign(data.skills[0], { damageAttribute: "unknown" });
        }
    },
    {
        description: "unknown class references",
        message: 'classSkills[0].classId: unknown reference "missing"',
        change: (data) => {
            data.classSkills[0].classId = "missing";
        }
    },
    {
        description: "duplicate skill assignments",
        message: 'classSkills[4]: duplicate assignment ["warrior","warrior-slash"]',
        change: (data) => data.classSkills.push(data.classSkills[0])
    },
    {
        description: "player skills assigned as class skills",
        message: "classSkills[0].skillId: must reference a skill with class scope",
        change: (data) => {
            data.classSkills[0].skillId = "player-quick-strike";
        }
    },
    {
        description: "class skills assigned as learned player skills",
        message: "characterSkills[0].skillId: must reference a skill with player scope",
        change: (data) => {
            data.characterSkills[0].skillId = "warrior-slash";
        }
    },
    {
        description: "unreachable skill levels",
        message: "classSkills[0].requiredLevel: exceeds the configured maximum level 99",
        change: (data) => {
            data.classSkills[0].requiredLevel = 100;
        }
    },
    {
        description: "missing initial experience threshold",
        message: "levelThresholds: must contain level 1 with zero experience",
        change: (data) => {
            data.levelThresholds = [];
        }
    },
    {
        description: "nonconsecutive levels",
        message: "levelThresholds[level=3].level: expected consecutive level 2",
        change: (data) => {
            data.levelThresholds[1].level = 7;
        }
    },
    {
        description: "decreasing experience thresholds",
        message: "levelThresholds[level=3].experience: must exceed the previous level threshold",
        change: (data) => {
            data.levelThresholds[2].experience = 40;
        }
    },
    {
        description: "unsafe experience values",
        message: "characters[example-warrior].experience: must be a safe integer",
        change: (data) => {
            data.characters[0].experience = Number.MAX_SAFE_INTEGER + 1;
        }
    },
    {
        description: "resources above their maximum",
        message: "characters[example-warrior].health: must not exceed maxHealth (20)",
        change: (data) => {
            data.characters[0].health = 21;
        }
    },
    {
        description: "unknown item slot types",
        message: "itemTemplates[iron-sword].slotType: no matching slot template",
        change: (data) => {
            data.itemTemplates[0].slotType = "unknown";
        }
    },
    {
        description: "incompatible equipment",
        message: "itemInstances[example-staff-1].slotId: item type does not match slot type head",
        change: (data) => {
            data.itemInstances[1].slotId = "head";
        }
    },
    {
        description: "equipment without an owned slot",
        message: "itemInstances[example-staff-1].slotId: slot does not belong to this character",
        change: (data) => {
            data.characterSlots = data.characterSlots.filter(
                (entry) => entry.characterId !== "example-mage" || entry.slotId !== "main-hand"
            );
        }
    },
    {
        description: "two items in the same slot",
        message: "itemInstances[second-staff].slotId: slot is already occupied by another item",
        change: (data) => data.itemInstances.push({ ...data.itemInstances[1], id: "second-staff" })
    },
    {
        description: "items without an owner",
        message: 'itemInstances[example-sword-1].characterId: unknown reference "missing"',
        change: (data) => {
            data.itemInstances[0].characterId = "missing";
        }
    },
    {
        description: "nonzero initial experience",
        message: "levelThresholds[level=1].experience: must be zero for level 1",
        change: (data) => {
            data.levelThresholds[0].experience = 1;
        }
    },
    {
        description: "fractional experience",
        message: "characters[example-warrior].experience: must be a safe integer",
        change: (data) => {
            data.characters[0].experience = 1.5;
        }
    },
    {
        description: "non-finite current resources",
        message: "characters[example-warrior].health: must be a finite number",
        change: (data) => {
            data.characters[0].health = NaN;
        }
    },
    {
        description: "unknown item skill references",
        message: 'itemSkills[0].skillId: unknown reference "missing"',
        change: (data) => {
            data.itemSkills[0].skillId = "missing";
        }
    },
    {
        description: "duplicate character slots",
        message: 'characterSlots[6]: duplicate assignment ["example-warrior","main-hand"]',
        change: (data) => data.characterSlots.push(data.characterSlots[0])
    },
    {
        description: "duplicate item instances",
        message: 'itemInstances[4].id: duplicate id "example-sword-1"',
        change: (data) => data.itemInstances.push(data.itemInstances[0])
    }
];

test.each(INVALID_SEEDS)("Seed validation rejects $description", ({ change, message }) => {
    const DATA = structuredClone(GAME_SEED);
    change(DATA);
    expect(() => new SeedValidator().validate(DATA)).toThrow(new RangeError(message));
});

test("Validation leaves seed data unchanged even when levels are unsorted", () => {
    const DATA = structuredClone(GAME_SEED);
    DATA.levelThresholds.reverse();
    const BEFORE = structuredClone(DATA);
    new SeedValidator().validate(DATA);
    expect(DATA).toEqual(BEFORE);
});

test("A validator can be reused after rejecting another seed", () => {
    const VALIDATOR = new SeedValidator();
    const DATA = structuredClone(GAME_SEED);
    DATA.classes[0].strength = -1;
    expect(() => VALIDATOR.validate(DATA)).toThrow(RangeError);
    expect(() => VALIDATOR.validate(GAME_SEED)).not.toThrow();
});

test("Fractional character resources remain valid", () => {
    const DATA = structuredClone(GAME_SEED);
    DATA.characters[0].maxHealth = 20.5;
    DATA.characters[0].health = 20.25;
    expect(() => new SeedValidator().validate(DATA)).not.toThrow();
});
