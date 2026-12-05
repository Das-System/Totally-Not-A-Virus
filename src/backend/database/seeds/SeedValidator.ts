import { Item } from "../../entities/Item.ts";
import { Skill } from "../../entities/Skill.ts";
import { ATTRIBUTES } from "../../entities/gameData.ts";
import type { Skills } from "../../entities/interfaces.ts";
import type {
    AttributeValues,
    CharacterRecord,
    ClassRecord,
    DatabaseSeedData,
    ItemTemplateRecord,
    ResourceLimits,
    SlotTemplateRecord
} from "../DatabaseModels.ts";

/** Local lookups shared by the validation steps; no database access is needed. */
interface SeedReferences {
    classes: Map<string, ClassRecord>;
    skills: Map<string, Skills>;
    items: Map<string, ItemTemplateRecord>;
    slots: Map<string, SlotTemplateRecord>;
    characters: Map<string, CharacterRecord>;
}

/** Check all seed values and references before the first database write. */
export class SeedValidator {
    public validate(data: DatabaseSeedData): void {
        const REFERENCES = this._createReferences(data);
        this._validateDefinitions(data);
        this._validateAssignments(data, REFERENCES);
        this._validateLevels(data);
        this._validateCharacters(data, REFERENCES);
        this._validateEquipment(data, REFERENCES);
    }

    /** Build reference lookups and reject invalid or duplicate definition IDs. */
    private _createReferences(data: DatabaseSeedData): SeedReferences {
        return {
            classes: this._index(data.classes, "classes"),
            skills: this._index(data.skills, "skills"),
            items: this._index(data.itemTemplates, "itemTemplates"),
            slots: this._index(data.slotTemplates, "slotTemplates"),
            characters: this._index(data.characters, "characters")
        };
    }

    /** Validate reusable class and slot definitions before their assignments. */
    private _validateDefinitions(data: DatabaseSeedData): void {
        for (const CLASS of data.classes) {
            const PATH = `classes[${CLASS.id}]`;
            this._text(CLASS.name, `${PATH}.name`);
            this._text(CLASS.description, `${PATH}.description`);
            this._baseValues(CLASS, PATH);
        }
        for (const SLOT of data.slotTemplates) {
            const PATH = `slotTemplates[${SLOT.id}]`;
            this._text(SLOT.name, `${PATH}.name`);
            this._text(SLOT.description, `${PATH}.description`);
            this._text(SLOT.type, `${PATH}.type`, 64);
        }
        this._validateSkills(data.skills);
        this._validateItems(data);
    }

    /** Identify invalid skill fields before applying the existing game-model checks. */
    private _validateSkills(skills: readonly Skills[]): void {
        for (const SKILL of skills) {
            const PATH = `skills[${SKILL.id}]`;
            this._text(SKILL.name, `${PATH}.name`);
            this._text(SKILL.description, `${PATH}.description`);
            if (!["class", "player", "enemy"].includes(SKILL.scope)) {
                throw new RangeError(`${PATH}.scope: must be class, player or enemy`);
            }
            if (!Object.hasOwn(ATTRIBUTES, SKILL.damageAttribute)) {
                throw new RangeError(`${PATH}.damageAttribute: unknown attribute`);
            }
            for (const FIELD of [
                "manaCost",
                "spCost",
                "damageMulti",
                "critChance",
                "critDamage"
            ] as const) {
                this._number(SKILL[FIELD], 0, `${PATH}.${FIELD}`);
            }
            if (SKILL.critChance > 1) {
                throw new RangeError(`${PATH}.critChance: must not exceed 1`);
            }
            new Skill(SKILL);
        }
    }

    /** Validate item modifiers and require matching slot templates for equipment types. */
    private _validateItems(data: DatabaseSeedData): void {
        for (const ITEM of data.itemTemplates) {
            const PATH = `itemTemplates[${ITEM.id}]`;
            this._text(ITEM.name, `${PATH}.name`);
            this._text(ITEM.description, `${PATH}.description`);
            this._attributes(ITEM, PATH, true);
            if (ITEM.slotType !== null) {
                this._text(ITEM.slotType, `${PATH}.slotType`, 64);
                if (!data.slotTemplates.some((slot) => slot.type === ITEM.slotType)) {
                    throw new RangeError(`${PATH}.slotType: no matching slot template`);
                }
            }
            new Item({
                ...ITEM,
                attribute: {
                    strength: ITEM.strength,
                    dexterity: ITEM.dexterity,
                    intelligence: ITEM.intelligence,
                    wisdom: ITEM.wisdom,
                    luck: ITEM.luck
                },
                skill: []
            });
        }
    }

    /** Check unique skill assignments, existing targets and the expected skill origins. */
    private _validateAssignments(data: DatabaseSeedData, references: SeedReferences): void {
        this._unique(
            data.classSkills.map((entry) => [entry.classId, entry.skillId]),
            "classSkills"
        );
        for (const [INDEX, ENTRY] of data.classSkills.entries()) {
            const PATH = `classSkills[${INDEX}]`;
            this._reference(references.classes, ENTRY.classId, `${PATH}.classId`);
            const SKILL = this._reference(references.skills, ENTRY.skillId, `${PATH}.skillId`);
            this._integer(ENTRY.requiredLevel, 1, `${PATH}.requiredLevel`);
            if (SKILL.scope !== "class") {
                throw new RangeError(`${PATH}.skillId: must reference a skill with class scope`);
            }
        }
        this._unique(
            data.itemSkills.map((entry) => [entry.itemTemplateId, entry.skillId]),
            "itemSkills"
        );
        for (const [INDEX, ENTRY] of data.itemSkills.entries()) {
            const PATH = `itemSkills[${INDEX}]`;
            this._reference(references.items, ENTRY.itemTemplateId, `${PATH}.itemTemplateId`);
            this._reference(references.skills, ENTRY.skillId, `${PATH}.skillId`);
        }
        this._unique(
            data.characterSkills.map((entry) => [entry.characterId, entry.skillId]),
            "characterSkills"
        );
        for (const [INDEX, ENTRY] of data.characterSkills.entries()) {
            const PATH = `characterSkills[${INDEX}]`;
            this._reference(references.characters, ENTRY.characterId, `${PATH}.characterId`);
            const SKILL = this._reference(references.skills, ENTRY.skillId, `${PATH}.skillId`);
            if (SKILL.scope !== "player") {
                throw new RangeError(`${PATH}.skillId: must reference a skill with player scope`);
            }
        }
    }

    /** Require consecutive levels and increasing cumulative experience without changing the input. */
    private _validateLevels(data: DatabaseSeedData): void {
        const LEVELS = [...data.levelThresholds].sort(
            (first, second) => first.level - second.level
        );
        if (LEVELS.length === 0) {
            throw new RangeError("levelThresholds: must contain level 1 with zero experience");
        }
        for (const [INDEX, THRESHOLD] of LEVELS.entries()) {
            const PATH = `levelThresholds[level=${THRESHOLD.level}]`;
            this._integer(THRESHOLD.experience, 0, `${PATH}.experience`);
            if (THRESHOLD.level !== INDEX + 1) {
                throw new RangeError(`${PATH}.level: expected consecutive level ${INDEX + 1}`);
            }
            if (INDEX === 0 && THRESHOLD.experience !== 0) {
                throw new RangeError(`${PATH}.experience: must be zero for level 1`);
            }
            if (INDEX > 0 && THRESHOLD.experience <= LEVELS[INDEX - 1].experience) {
                throw new RangeError(
                    `${PATH}.experience: must exceed the previous level threshold`
                );
            }
        }
        for (const [INDEX, ENTRY] of data.classSkills.entries()) {
            if (ENTRY.requiredLevel > LEVELS.length) {
                throw new RangeError(
                    `classSkills[${INDEX}].requiredLevel: exceeds the configured maximum level ${LEVELS.length}`
                );
            }
        }
    }

    /** Reject invalid resources instead of silently clamping imported character values. */
    private _validateCharacters(data: DatabaseSeedData, references: SeedReferences): void {
        for (const CHARACTER of data.characters) {
            const PATH = `characters[${CHARACTER.id}]`;
            this._text(CHARACTER.name, `${PATH}.name`);
            this._reference(references.classes, CHARACTER.classId, `${PATH}.classId`);
            this._baseValues(CHARACTER, PATH);
            this._integer(CHARACTER.experience, 0, `${PATH}.experience`);
            for (const [CURRENT, MAXIMUM] of [
                ["health", "maxHealth"],
                ["mana", "maxMana"],
                ["sp", "maxSp"]
            ] as const) {
                this._number(CHARACTER[CURRENT], 0, `${PATH}.${CURRENT}`);
                if (CHARACTER[CURRENT] > CHARACTER[MAXIMUM]) {
                    throw new RangeError(
                        `${PATH}.${CURRENT}: must not exceed ${MAXIMUM} (${CHARACTER[MAXIMUM]})`
                    );
                }
            }
        }
    }

    /** Check owned slots, item compatibility and exclusive equipment assignments. */
    private _validateEquipment(data: DatabaseSeedData, references: SeedReferences): void {
        this._unique(
            data.characterSlots.map((entry) => [entry.characterId, entry.slotId]),
            "characterSlots"
        );
        for (const [INDEX, ENTRY] of data.characterSlots.entries()) {
            const PATH = `characterSlots[${INDEX}]`;
            this._reference(references.characters, ENTRY.characterId, `${PATH}.characterId`);
            this._reference(references.slots, ENTRY.slotId, `${PATH}.slotId`);
        }
        this._index(data.itemInstances, "itemInstances");
        const OCCUPIED_SLOTS = new Set<string>();
        for (const INSTANCE of data.itemInstances) {
            const PATH = `itemInstances[${INSTANCE.id}]`;
            const TEMPLATE = this._reference(
                references.items,
                INSTANCE.itemTemplateId,
                `${PATH}.itemTemplateId`
            );
            this._reference(references.characters, INSTANCE.characterId, `${PATH}.characterId`);
            if (INSTANCE.slotId === null) {
                continue;
            }
            const SLOT = this._reference(references.slots, INSTANCE.slotId, `${PATH}.slotId`);
            if (
                !data.characterSlots.some(
                    (entry) =>
                        entry.characterId === INSTANCE.characterId &&
                        entry.slotId === INSTANCE.slotId
                )
            ) {
                throw new RangeError(`${PATH}.slotId: slot does not belong to this character`);
            }
            if (TEMPLATE.slotType !== SLOT.type) {
                throw new RangeError(
                    `${PATH}.slotId: item type does not match slot type ${SLOT.type}`
                );
            }
            const KEY = JSON.stringify([INSTANCE.characterId, INSTANCE.slotId]);
            if (OCCUPIED_SLOTS.has(KEY)) {
                throw new RangeError(`${PATH}.slotId: slot is already occupied by another item`);
            }
            OCCUPIED_SLOTS.add(KEY);
        }
    }

    /** Report array positions for invalid IDs, which cannot identify their own records yet. */
    private _index<T extends { readonly id: string }>(
        entries: readonly T[],
        collection: string
    ): Map<string, T> {
        const INDEX = new Map<string, T>();
        for (const [POSITION, ENTRY] of entries.entries()) {
            const PATH = `${collection}[${POSITION}].id`;
            this._text(ENTRY.id, PATH, 64);
            if (INDEX.has(ENTRY.id)) {
                throw new RangeError(`${PATH}: duplicate id "${ENTRY.id}"`);
            }
            INDEX.set(ENTRY.id, ENTRY);
        }
        return INDEX;
    }

    /** Resolve an assignment target and include the referring field in any error. */
    private _reference<T>(index: Map<string, T>, id: string, path: string): T {
        const ENTRY = index.get(id);
        if (ENTRY === undefined) {
            throw new RangeError(`${path}: unknown reference "${id}"`);
        }
        return ENTRY;
    }

    /** Compare complete key tuples and report the duplicate assignment's array position. */
    private _unique(keys: readonly string[][], collection: string): void {
        const SEEN = new Set<string>();
        for (const [INDEX, KEY] of keys.entries()) {
            const VALUE = JSON.stringify(KEY);
            if (SEEN.has(VALUE)) {
                throw new RangeError(`${collection}[${INDEX}]: duplicate assignment ${VALUE}`);
            }
            SEEN.add(VALUE);
        }
    }

    /** Match required text fields and maximum database column lengths. */
    private _text(value: string, path: string, maximum = 191): void {
        if (typeof value !== "string" || value.trim() === "") {
            throw new RangeError(`${path}: must be a non-empty string`);
        }
        if (value.length > maximum) {
            throw new RangeError(`${path}: must contain at most ${maximum} characters`);
        }
    }

    private _number(value: number, minimum: number, path: string): void {
        if (!Number.isFinite(value)) {
            throw new RangeError(`${path}: must be a finite number`);
        }
        if (value < minimum) {
            throw new RangeError(`${path}: must be at least ${minimum}`);
        }
    }

    /** Reject fractions and values that JavaScript cannot represent exactly. */
    private _integer(value: number, minimum: number, path: string): void {
        this._number(value, minimum, path);
        if (!Number.isSafeInteger(value)) {
            throw new RangeError(`${path}: must be a safe integer`);
        }
    }

    private _attributes(values: AttributeValues, path: string, allowPenalties = false): void {
        // Negative values are allowed for item modifiers, but not for base attributes.
        for (const ATTRIBUTE of Object.keys(ATTRIBUTES) as (keyof AttributeValues)[]) {
            this._number(
                values[ATTRIBUTE],
                allowPenalties ? -Number.MAX_VALUE : 0,
                `${path}.${ATTRIBUTE}`
            );
        }
    }

    /** Apply the same base-value rules to class defaults and stored characters. */
    private _baseValues(values: AttributeValues & ResourceLimits, path: string): void {
        this._attributes(values, path);
        this._number(values.maxHealth, 1, `${path}.maxHealth`);
        this._number(values.maxMana, 0, `${path}.maxMana`);
        this._number(values.maxSp, 0, `${path}.maxSp`);
        this._number(values.initiative, 0, `${path}.initiative`);
    }
}
