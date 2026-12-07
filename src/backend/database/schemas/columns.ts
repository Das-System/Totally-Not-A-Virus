import type { EntitySchemaColumnOptions, ValueTransformer } from "typeorm";
import type { AttributeValues, ResourceLimits } from "../DatabaseModels.ts";

/** Use the same length and case-sensitive comparison for IDs and their references. */
export const ID_COLUMN = {
    type: "varchar",
    length: 64,
    collation: "utf8mb4_bin"
} satisfies EntitySchemaColumnOptions;

/** Store stable locale keys instead of translated display text. */
export const TEXT_COLUMN = {
    type: "varchar",
    length: 191,
    collation: "utf8mb4_bin"
} satisfies EntitySchemaColumnOptions;

/** MariaDB returns BIGINT as text; keep the game's safe integer number contract. */
export const EXPERIENCE_TRANSFORMER: ValueTransformer = {
    to(value: number): number {
        if (!Number.isSafeInteger(value) || value < 0) {
            throw new RangeError("experience must be a non-negative safe integer");
        }
        return value;
    },
    from(value: string | number): number {
        const EXPERIENCE = Number(value);
        if (!Number.isSafeInteger(EXPERIENCE) || EXPERIENCE < 0) {
            throw new RangeError("stored experience exceeds the game's integer range");
        }
        return EXPERIENCE;
    }
};

/** Store integer experience exactly and validate conversion at the database boundary. */
export const EXPERIENCE_COLUMN = {
    type: "bigint",
    unsigned: true,
    transformer: EXPERIENCE_TRANSFORMER
} satisfies EntitySchemaColumnOptions;

/** Keep the five attributes aligned with the existing game interfaces. */
export const ATTRIBUTE_COLUMNS = {
    strength: { type: "double", default: 0 },
    dexterity: { type: "double", default: 0 },
    intelligence: { type: "double", default: 0 },
    wisdom: { type: "double", default: 0 },
    luck: { type: "double", default: 0 }
} satisfies Record<keyof AttributeValues, EntitySchemaColumnOptions>;

/** Map TypeScript resource names to database columns with underscores. */
export const RESOURCE_COLUMNS = {
    maxHealth: { name: "max_health", type: "double" },
    maxMana: { name: "max_mana", type: "double" },
    maxSp: { name: "max_sp", type: "double" },
    initiative: { type: "double" }
} satisfies Record<keyof ResourceLimits, EntitySchemaColumnOptions>;
