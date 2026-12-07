import { EntitySchema } from "typeorm";
import type { Skills } from "../../entities/interfaces.ts";
import type {
    ClassRecord,
    ClassSkillRecord,
    ItemTemplateRecord,
    ItemSkillRecord,
    SlotTemplateRecord,
    LevelThresholdRecord
} from "../DatabaseModels.ts";
import {
    ATTRIBUTE_COLUMNS,
    EXPERIENCE_COLUMN,
    ID_COLUMN,
    RESOURCE_COLUMNS,
    TEXT_COLUMN
} from "./columns.ts";

/** Store class defaults independently of each character's current state. */
export const CLASS_SCHEMA = new EntitySchema<ClassRecord>({
    name: "GameClass",
    tableName: "classes",
    columns: {
        id: { ...ID_COLUMN, primary: true },
        name: TEXT_COLUMN,
        description: TEXT_COLUMN,
        ...RESOURCE_COLUMNS,
        ...ATTRIBUTE_COLUMNS
    }
});

/** Share one skill definition between class, equipment and learned-skill assignments. */
export const SKILL_SCHEMA = new EntitySchema<Skills>({
    name: "SkillDefinition",
    tableName: "skills",
    columns: {
        id: { ...ID_COLUMN, primary: true },
        name: TEXT_COLUMN,
        description: TEXT_COLUMN,
        scope: { type: "enum", enum: ["class", "player", "enemy"] },
        manaCost: { name: "mana_cost", type: "double" },
        spCost: { name: "sp_cost", type: "double" },
        damageMulti: { name: "damage_multi", type: "double" },
        damageAttribute: {
            name: "damage_attribute",
            type: "enum",
            enum: ["strength", "dexterity", "intelligence", "wisdom", "luck"]
        },
        critChance: { name: "crit_chance", type: "double" },
        critDamage: { name: "crit_damage", type: "double" }
    }
});

/** A composite key permits each class-skill assignment once and stores its unlock level. */
export const CLASS_SKILL_SCHEMA = new EntitySchema<ClassSkillRecord>({
    name: "ClassSkill",
    tableName: "class_skills",
    columns: {
        classId: { ...ID_COLUMN, name: "class_id", primary: true },
        skillId: { ...ID_COLUMN, name: "skill_id", primary: true },
        requiredLevel: { name: "required_level", type: "int", unsigned: true, default: 1 }
    },
    foreignKeys: [
        {
            name: "fk_class_skills_class",
            target: "GameClass",
            columnNames: ["classId"],
            referencedColumnNames: ["id"],
            onDelete: "CASCADE",
            onUpdate: "RESTRICT"
        }
    ],
    relations: {
        skill: {
            target: "SkillDefinition",
            type: "many-to-one",
            joinColumn: { name: "skill_id", foreignKeyConstraintName: "fk_class_skills_skill" },
            nullable: false,
            onDelete: "RESTRICT",
            onUpdate: "RESTRICT"
        }
    }
});

/** Store reusable item properties; each owned copy is a separate item instance. */
export const ITEM_TEMPLATE_SCHEMA = new EntitySchema<ItemTemplateRecord>({
    name: "ItemTemplate",
    tableName: "item_templates",
    columns: {
        id: { ...ID_COLUMN, primary: true },
        name: TEXT_COLUMN,
        description: TEXT_COLUMN,
        slotType: { ...ID_COLUMN, name: "slot_type", nullable: true },
        ...ATTRIBUTE_COLUMNS
    },
    relations: {
        skills: { target: "ItemSkill", type: "one-to-many", inverseSide: "itemTemplate" }
    }
});

/** Link item templates to granted skills without copying the skill values. */
export const ITEM_SKILL_SCHEMA = new EntitySchema<
    ItemSkillRecord & { itemTemplate?: ItemTemplateRecord }
>({
    name: "ItemSkill",
    tableName: "item_skills",
    columns: {
        itemTemplateId: { ...ID_COLUMN, name: "item_template_id", primary: true },
        skillId: { ...ID_COLUMN, name: "skill_id", primary: true }
    },
    relations: {
        itemTemplate: {
            target: "ItemTemplate",
            type: "many-to-one",
            inverseSide: "skills",
            joinColumn: {
                name: "item_template_id",
                foreignKeyConstraintName: "fk_item_skills_template"
            },
            nullable: false,
            onDelete: "CASCADE",
            onUpdate: "RESTRICT"
        },
        skill: {
            target: "SkillDefinition",
            type: "many-to-one",
            joinColumn: { name: "skill_id", foreignKeyConstraintName: "fk_item_skills_skill" },
            nullable: false,
            onDelete: "RESTRICT",
            onUpdate: "RESTRICT"
        }
    }
});

/** Distinguish the position, such as main-hand, from the compatible type, such as hand. */
export const SLOT_TEMPLATE_SCHEMA = new EntitySchema<SlotTemplateRecord>({
    name: "SlotTemplate",
    tableName: "equipment_slot_templates",
    columns: {
        id: { ...ID_COLUMN, primary: true },
        type: ID_COLUMN,
        name: TEXT_COLUMN,
        description: TEXT_COLUMN
    }
});

/** Store cumulative experience thresholds so player levels can be derived from experience. */
export const LEVEL_THRESHOLD_SCHEMA = new EntitySchema<LevelThresholdRecord>({
    name: "LevelThreshold",
    tableName: "level_thresholds",
    columns: {
        level: { type: "int", unsigned: true, primary: true },
        experience: EXPERIENCE_COLUMN
    },
    uniques: [{ name: "uq_level_threshold_experience", columns: ["experience"] }]
});
