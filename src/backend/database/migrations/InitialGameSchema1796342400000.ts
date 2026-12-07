import type { MigrationInterface, QueryRunner } from "typeorm";

// Keep this schema snapshot independent of later changes to the entity schemas.
// Reuse fixed SQL fragments within this migration without depending on current models.
const ATTRIBUTES = `
    strength double NOT NULL DEFAULT 0,
    dexterity double NOT NULL DEFAULT 0,
    intelligence double NOT NULL DEFAULT 0,
    wisdom double NOT NULL DEFAULT 0,
    luck double NOT NULL DEFAULT 0`;

const RESOURCES = `
    max_health double NOT NULL,
    max_mana double NOT NULL,
    max_sp double NOT NULL,
    initiative double NOT NULL`;

const BASE_VALUES_CHECK = `
    max_health >= 1 AND max_mana >= 0 AND max_sp >= 0 AND initiative >= 0 AND
    strength >= 0 AND dexterity >= 0 AND intelligence >= 0 AND wisdom >= 0 AND luck >= 0`;

const TABLE_DEFINITIONS: readonly (readonly [string, string])[] = [
    // Store class defaults before tables that reference a class.
    [
        "classes",
        `id varchar(64) NOT NULL PRIMARY KEY,
        name varchar(191) NOT NULL,
        description varchar(191) NOT NULL,
        ${RESOURCES}, ${ATTRIBUTES},
        CONSTRAINT ck_classes_text CHECK (TRIM(id) <> '' AND TRIM(name) <> '' AND TRIM(description) <> ''),
        CONSTRAINT ck_classes_values CHECK (${BASE_VALUES_CHECK})`
    ],
    // Define shared skill values and enforce their allowed ranges in MariaDB.
    [
        "skills",
        `id varchar(64) NOT NULL PRIMARY KEY,
        name varchar(191) NOT NULL,
        description varchar(191) NOT NULL,
        scope enum('class', 'player', 'enemy') NOT NULL,
        mana_cost double NOT NULL,
        sp_cost double NOT NULL,
        damage_multi double NOT NULL,
        damage_attribute enum('strength', 'dexterity', 'intelligence', 'wisdom', 'luck') NOT NULL,
        crit_chance double NOT NULL,
        crit_damage double NOT NULL,
        CONSTRAINT ck_skills_text CHECK (TRIM(id) <> '' AND TRIM(name) <> '' AND TRIM(description) <> ''),
        CONSTRAINT ck_skills_values CHECK (
            mana_cost >= 0 AND sp_cost >= 0 AND damage_multi >= 0 AND
            crit_chance BETWEEN 0 AND 1 AND crit_damage >= 0 AND
            scope IN ('class', 'player', 'enemy') AND
            damage_attribute IN ('strength', 'dexterity', 'intelligence', 'wisdom', 'luck')
        )`
    ],
    // Item modifiers may be negative; a null slot type prevents equipping.
    [
        "item_templates",
        `id varchar(64) NOT NULL PRIMARY KEY,
        name varchar(191) NOT NULL,
        description varchar(191) NOT NULL,
        slot_type varchar(64) NULL,
        ${ATTRIBUTES},
        CONSTRAINT ck_item_templates_text CHECK (
            TRIM(id) <> '' AND TRIM(name) <> '' AND TRIM(description) <> '' AND
            (slot_type IS NULL OR TRIM(slot_type) <> '')
        )`
    ],
    // Separate named equipment positions from their compatible item types.
    [
        "equipment_slot_templates",
        `id varchar(64) NOT NULL PRIMARY KEY,
        type varchar(64) NOT NULL,
        name varchar(191) NOT NULL,
        description varchar(191) NOT NULL,
        CONSTRAINT ck_slot_templates_text CHECK (
            TRIM(id) <> '' AND TRIM(type) <> '' AND TRIM(name) <> '' AND TRIM(description) <> ''
        )`
    ],
    // Experience is cumulative and must remain inside JavaScript's safe integer range.
    [
        "level_thresholds",
        `level int unsigned NOT NULL PRIMARY KEY,
        experience bigint unsigned NOT NULL,
        CONSTRAINT uq_level_threshold_experience UNIQUE (experience),
        CONSTRAINT ck_level_thresholds_values CHECK (
            level >= 1 AND experience <= 9007199254740991 AND
            ((level = 1 AND experience = 0) OR (level > 1 AND experience > 0))
        )`
    ],
    // Persist current resources together with their maxima and the character's class.
    [
        "player_characters",
        `id varchar(64) NOT NULL PRIMARY KEY,
        class_id varchar(64) NOT NULL,
        name varchar(191) NOT NULL,
        health double NOT NULL,
        mana double NOT NULL,
        sp double NOT NULL,
        experience bigint unsigned NOT NULL DEFAULT 0,
        ${RESOURCES}, ${ATTRIBUTES},
        CONSTRAINT fk_characters_class FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE RESTRICT,
        CONSTRAINT ck_characters_text CHECK (TRIM(id) <> '' AND TRIM(name) <> ''),
        CONSTRAINT ck_characters_values CHECK (
            ${BASE_VALUES_CHECK} AND
            health BETWEEN 0 AND max_health AND mana BETWEEN 0 AND max_mana AND
            sp BETWEEN 0 AND max_sp AND experience <= 9007199254740991
        )`
    ],
    // Each class-skill pair occurs once and records the required player level.
    [
        "class_skills",
        `class_id varchar(64) NOT NULL,
        skill_id varchar(64) NOT NULL,
        required_level int unsigned NOT NULL DEFAULT 1,
        PRIMARY KEY (class_id, skill_id),
        CONSTRAINT fk_class_skills_class FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
        CONSTRAINT fk_class_skills_skill FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE RESTRICT,
        CONSTRAINT ck_class_skills_level CHECK (required_level >= 1)`
    ],
    // Grant skills through item templates while keeping skill definitions shared.
    [
        "item_skills",
        `item_template_id varchar(64) NOT NULL,
        skill_id varchar(64) NOT NULL,
        PRIMARY KEY (item_template_id, skill_id),
        CONSTRAINT fk_item_skills_template FOREIGN KEY (item_template_id) REFERENCES item_templates(id) ON DELETE CASCADE,
        CONSTRAINT fk_item_skills_skill FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE RESTRICT`
    ],
    // Each character owns a separate occurrence of a named equipment slot.
    [
        "character_slots",
        `character_id varchar(64) NOT NULL,
        slot_id varchar(64) NOT NULL,
        PRIMARY KEY (character_id, slot_id),
        CONSTRAINT fk_character_slots_character FOREIGN KEY (character_id) REFERENCES player_characters(id) ON DELETE CASCADE,
        CONSTRAINT fk_character_slots_template FOREIGN KEY (slot_id) REFERENCES equipment_slot_templates(id) ON DELETE RESTRICT`
    ],
    // Learned skills belong to a character independently of equipment and class.
    [
        "character_skills",
        `character_id varchar(64) NOT NULL,
        skill_id varchar(64) NOT NULL,
        PRIMARY KEY (character_id, skill_id),
        CONSTRAINT fk_character_skills_character FOREIGN KEY (character_id) REFERENCES player_characters(id) ON DELETE CASCADE,
        CONSTRAINT fk_character_skills_skill FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE RESTRICT`
    ],
    // A paired owner-slot reference prevents cross-character equipment assignments.
    [
        "item_instances",
        `id varchar(64) NOT NULL PRIMARY KEY,
        item_template_id varchar(64) NOT NULL,
        character_id varchar(64) NOT NULL,
        slot_id varchar(64) NULL,
        CONSTRAINT uq_item_instances_slot UNIQUE (character_id, slot_id),
        CONSTRAINT fk_item_instances_template FOREIGN KEY (item_template_id) REFERENCES item_templates(id) ON DELETE RESTRICT,
        CONSTRAINT fk_item_instances_character FOREIGN KEY (character_id) REFERENCES player_characters(id) ON DELETE CASCADE,
        CONSTRAINT fk_item_instances_slot FOREIGN KEY (character_id, slot_id) REFERENCES character_slots(character_id, slot_id) ON DELETE RESTRICT,
        CONSTRAINT ck_item_instances_id CHECK (TRIM(id) <> '')`
    ]
];

/** Create the first game schema; MariaDB DDL commits independently of transactions. */
export class InitialGameSchema1796342400000 implements MigrationInterface {
    /** Apply this schema version in dependency order, creating referenced tables first. */
    public async up(queryRunner: QueryRunner): Promise<void> {
        // TypeORM 0.3 does not create MariaDB CHECK constraints through its schema API.
        for (const [TABLE, DEFINITION] of TABLE_DEFINITIONS) {
            await queryRunner.query(
                `CREATE TABLE \`${TABLE}\` (${DEFINITION}) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin`
            );
        }
    }

    /** Remove dependent tables before their references when reverting this version. */
    public async down(queryRunner: QueryRunner): Promise<void> {
        for (const [TABLE] of [...TABLE_DEFINITIONS].reverse()) {
            await queryRunner.dropTable(TABLE);
        }
    }
}
