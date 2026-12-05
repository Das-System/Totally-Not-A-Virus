import { EntitySchema } from "typeorm";
import type {
    CharacterRecord,
    CharacterSlotRecord,
    CharacterSkillRecord,
    ItemInstanceRecord
} from "../DatabaseModels.ts";
import {
    ATTRIBUTE_COLUMNS,
    EXPERIENCE_COLUMN,
    ID_COLUMN,
    RESOURCE_COLUMNS,
    TEXT_COLUMN
} from "./columns.ts";

/** Persist player progress and base attributes without adding equipment bonuses twice. */
export const CHARACTER_SCHEMA = new EntitySchema<CharacterRecord>({
    name: "PlayerCharacter",
    tableName: "player_characters",
    columns: {
        id: { ...ID_COLUMN, primary: true },
        classId: { ...ID_COLUMN, name: "class_id" },
        name: TEXT_COLUMN,
        health: { type: "double" },
        mana: { type: "double" },
        sp: { type: "double" },
        experience: { ...EXPERIENCE_COLUMN, default: 0 },
        ...RESOURCE_COLUMNS,
        ...ATTRIBUTE_COLUMNS
    },
    relations: {
        classDefinition: {
            target: "GameClass",
            type: "many-to-one",
            joinColumn: { name: "class_id", foreignKeyConstraintName: "fk_characters_class" },
            nullable: false,
            onDelete: "RESTRICT",
            onUpdate: "RESTRICT"
        },
        items: { target: "ItemInstance", type: "one-to-many", inverseSide: "owner" },
        slots: { target: "CharacterSlot", type: "one-to-many", inverseSide: "character" },
        skills: { target: "CharacterSkill", type: "one-to-many", inverseSide: "character" }
    }
});

/** The composite key gives each character one occurrence of each named slot. */
export const CHARACTER_SLOT_SCHEMA = new EntitySchema<
    CharacterSlotRecord & { character?: CharacterRecord }
>({
    name: "CharacterSlot",
    tableName: "character_slots",
    columns: {
        characterId: { ...ID_COLUMN, name: "character_id", primary: true },
        slotId: { ...ID_COLUMN, name: "slot_id", primary: true }
    },
    relations: {
        character: {
            target: "PlayerCharacter",
            type: "many-to-one",
            inverseSide: "slots",
            joinColumn: {
                name: "character_id",
                foreignKeyConstraintName: "fk_character_slots_character"
            },
            nullable: false,
            onDelete: "CASCADE",
            onUpdate: "RESTRICT"
        },
        template: {
            target: "SlotTemplate",
            type: "many-to-one",
            joinColumn: {
                name: "slot_id",
                foreignKeyConstraintName: "fk_character_slots_template"
            },
            nullable: false,
            onDelete: "RESTRICT",
            onUpdate: "RESTRICT"
        }
    }
});

/** Store individual owned items; a null slot keeps an item in the inventory. */
export const ITEM_INSTANCE_SCHEMA = new EntitySchema<
    ItemInstanceRecord & { owner?: CharacterRecord; slot?: CharacterSlotRecord }
>({
    name: "ItemInstance",
    tableName: "item_instances",
    columns: {
        id: { ...ID_COLUMN, primary: true },
        itemTemplateId: { ...ID_COLUMN, name: "item_template_id" },
        characterId: { ...ID_COLUMN, name: "character_id" },
        slotId: { ...ID_COLUMN, name: "slot_id", nullable: true }
    },
    // Occupied slots are unique; multiple inventory entries with a null slot are allowed.
    uniques: [{ name: "uq_item_instances_slot", columns: ["characterId", "slotId"] }],
    relations: {
        template: {
            target: "ItemTemplate",
            type: "many-to-one",
            joinColumn: {
                name: "item_template_id",
                foreignKeyConstraintName: "fk_item_instances_template"
            },
            nullable: false,
            onDelete: "RESTRICT",
            onUpdate: "RESTRICT"
        },
        owner: {
            target: "PlayerCharacter",
            type: "many-to-one",
            inverseSide: "items",
            joinColumn: {
                name: "character_id",
                foreignKeyConstraintName: "fk_item_instances_character"
            },
            nullable: false,
            onDelete: "CASCADE",
            onUpdate: "RESTRICT"
        },
        // Match owner and slot together so items cannot use another character's slot.
        slot: {
            target: "CharacterSlot",
            type: "many-to-one",
            joinColumn: [
                {
                    name: "character_id",
                    referencedColumnName: "characterId",
                    foreignKeyConstraintName: "fk_item_instances_slot"
                },
                {
                    name: "slot_id",
                    referencedColumnName: "slotId",
                    foreignKeyConstraintName: "fk_item_instances_slot"
                }
            ],
            nullable: true,
            onDelete: "RESTRICT",
            onUpdate: "RESTRICT"
        }
    }
});

/** Store learned player skills separately from class and equipped-item definitions. */
export const CHARACTER_SKILL_SCHEMA = new EntitySchema<
    CharacterSkillRecord & { character?: CharacterRecord }
>({
    name: "CharacterSkill",
    tableName: "character_skills",
    columns: {
        characterId: { ...ID_COLUMN, name: "character_id", primary: true },
        skillId: { ...ID_COLUMN, name: "skill_id", primary: true }
    },
    relations: {
        character: {
            target: "PlayerCharacter",
            type: "many-to-one",
            inverseSide: "skills",
            joinColumn: {
                name: "character_id",
                foreignKeyConstraintName: "fk_character_skills_character"
            },
            nullable: false,
            onDelete: "CASCADE",
            onUpdate: "RESTRICT"
        },
        skill: {
            target: "SkillDefinition",
            type: "many-to-one",
            joinColumn: { name: "skill_id", foreignKeyConstraintName: "fk_character_skills_skill" },
            nullable: false,
            onDelete: "RESTRICT",
            onUpdate: "RESTRICT"
        }
    }
});
