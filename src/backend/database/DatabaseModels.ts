import type { Skills, TextKey } from "../entities/interfaces.ts";

// Optional relation fields are populated only when the corresponding joins are requested.
/** Base values are stored separately from bonuses granted by equipment. */
export interface AttributeValues {
    strength: number;
    dexterity: number;
    intelligence: number;
    wisdom: number;
    luck: number;
}

/** Shared resource limits and turn-order value for classes and character state. */
export interface ResourceLimits {
    maxHealth: number;
    maxMana: number;
    maxSp: number;
    initiative: number;
}

/** Class definition with the initial values for new characters. */
export interface ClassRecord extends AttributeValues, ResourceLimits {
    id: string;
    name: TextKey;
    description: TextKey;
}

/** Assign a skill to a class and record its minimum required player level. */
export interface ClassSkillRecord {
    classId: string;
    skillId: string;
    requiredLevel: number;
    skill?: Skills;
}

/** Reusable item definition; attributes represent bonuses or penalties. */
export interface ItemTemplateRecord extends AttributeValues {
    id: string;
    name: TextKey;
    description: TextKey;
    slotType: string | null;
    skills?: ItemSkillRecord[];
}

/** Associate an item definition with a skill granted while it is equipped. */
export interface ItemSkillRecord {
    itemTemplateId: string;
    skillId: string;
    skill?: Skills;
}

/** Describe a named equipment position and its accepted item type. */
export interface SlotTemplateRecord {
    id: string;
    type: string;
    name: TextKey;
    description: TextKey;
}

/** Total experience required to reach a level, including level one at zero. */
export interface LevelThresholdRecord {
    level: number;
    experience: number;
}

/** The player level is derived from experience and is not stored a second time. */
export interface CharacterRecord extends AttributeValues, ResourceLimits {
    id: string;
    classId: string;
    name: TextKey;
    health: number;
    mana: number;
    sp: number;
    experience: number;
    classDefinition?: ClassRecord;
    items?: ItemInstanceRecord[];
    slots?: CharacterSlotRecord[];
    skills?: CharacterSkillRecord[];
}

/** Give one character its own occurrence of an equipment slot. */
export interface CharacterSlotRecord {
    characterId: string;
    slotId: string;
    template?: SlotTemplateRecord;
}

/** A null slotId places this unique item instance in its owner's inventory. */
export interface ItemInstanceRecord {
    id: string;
    itemTemplateId: string;
    characterId: string;
    slotId: string | null;
    template?: ItemTemplateRecord;
}

/** Track individually learned skills separately from class and equipment skills. */
export interface CharacterSkillRecord {
    characterId: string;
    skillId: string;
    skill?: Skills;
}

/** Keep all seed collections under one shared type for validation and insertion. */
export interface DatabaseSeedData {
    classes: ClassRecord[];
    skills: Skills[];
    classSkills: ClassSkillRecord[];
    itemTemplates: ItemTemplateRecord[];
    itemSkills: ItemSkillRecord[];
    slotTemplates: SlotTemplateRecord[];
    levelThresholds: LevelThresholdRecord[];
    characters: CharacterRecord[];
    characterSlots: CharacterSlotRecord[];
    itemInstances: ItemInstanceRecord[];
    characterSkills: CharacterSkillRecord[];
}
