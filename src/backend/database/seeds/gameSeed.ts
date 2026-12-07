import { LEVEL_THRESHOLDS } from "../../entities/gameData.ts";
import type { Skills } from "../../entities/interfaces.ts";
import type { AttributeValues, DatabaseSeedData } from "../DatabaseModels.ts";

// Start with complete attribute sets and override only the intended sample values.
const NEUTRAL_ATTRIBUTES: AttributeValues = {
    strength: 0,
    dexterity: 0,
    intelligence: 0,
    wisdom: 0,
    luck: 0
};

// Share neutral costs and factors across the sample skill definitions.
const SKILL_DEFAULTS = {
    manaCost: 0,
    spCost: 0,
    damageMulti: 1,
    critChance: 0.1,
    critDamage: 1.5
};

/** Provisional development values, not final combat balancing or translated text. */
const SKILLS: Skills[] = [
    {
        ...SKILL_DEFAULTS,
        id: "warrior-slash",
        name: "skill.warrior.slash.name",
        description: "skill.warrior.slash.description",
        scope: "class",
        spCost: 1,
        damageAttribute: "strength"
    },
    {
        ...SKILL_DEFAULTS,
        id: "warrior-heavy-strike",
        name: "skill.warrior.heavyStrike.name",
        description: "skill.warrior.heavyStrike.description",
        scope: "class",
        spCost: 2,
        damageMulti: 1.5,
        damageAttribute: "strength"
    },
    {
        ...SKILL_DEFAULTS,
        id: "mage-fireball",
        name: "skill.mage.fireball.name",
        description: "skill.mage.fireball.description",
        scope: "class",
        manaCost: 2,
        damageAttribute: "intelligence"
    },
    {
        ...SKILL_DEFAULTS,
        id: "mage-ice-shard",
        name: "skill.mage.iceShard.name",
        description: "skill.mage.iceShard.description",
        scope: "class",
        manaCost: 1,
        spCost: 1,
        damageAttribute: "wisdom"
    },
    {
        ...SKILL_DEFAULTS,
        id: "player-quick-strike",
        name: "skill.player.quickStrike.name",
        description: "skill.player.quickStrike.description",
        scope: "player",
        spCost: 1,
        damageAttribute: "dexterity"
    },
    {
        ...SKILL_DEFAULTS,
        id: "player-arcane-strike",
        name: "skill.player.arcaneStrike.name",
        description: "skill.player.arcaneStrike.description",
        scope: "player",
        manaCost: 1,
        damageAttribute: "intelligence"
    }
];

export const GAME_SEED: DatabaseSeedData = {
    // Class defaults are provisional development values, independent of player progress.
    classes: [
        {
            ...NEUTRAL_ATTRIBUTES,
            id: "warrior",
            name: "character.warrior.name",
            description: "class.warrior.description",
            maxHealth: 20,
            maxMana: 5,
            maxSp: 5,
            initiative: 1,
            strength: 5,
            dexterity: 2
        },
        {
            ...NEUTRAL_ATTRIBUTES,
            id: "mage",
            name: "character.mage.name",
            description: "class.mage.description",
            maxHealth: 12,
            maxMana: 10,
            maxSp: 3,
            initiative: 1,
            intelligence: 5,
            wisdom: 2
        }
    ],
    skills: SKILLS,
    // Both example classes can use their two class skills from the first level.
    classSkills: [
        { classId: "warrior", skillId: "warrior-slash", requiredLevel: 1 },
        { classId: "warrior", skillId: "warrior-heavy-strike", requiredLevel: 1 },
        { classId: "mage", skillId: "mage-fireball", requiredLevel: 1 },
        { classId: "mage", skillId: "mage-ice-shard", requiredLevel: 1 }
    ],
    // Cover equipment bonuses, penalties and an item that cannot be equipped.
    itemTemplates: [
        {
            ...NEUTRAL_ATTRIBUTES,
            id: "iron-sword",
            name: "item.ironSword.name",
            description: "item.ironSword.description",
            slotType: "hand",
            strength: 2
        },
        {
            ...NEUTRAL_ATTRIBUTES,
            id: "training-staff",
            name: "item.trainingStaff.name",
            description: "item.trainingStaff.description",
            slotType: "hand",
            intelligence: 3,
            strength: -1
        },
        {
            ...NEUTRAL_ATTRIBUTES,
            id: "cloth-hood",
            name: "item.clothHood.name",
            description: "item.clothHood.description",
            slotType: "head",
            wisdom: 1
        },
        {
            ...NEUTRAL_ATTRIBUTES,
            id: "supply-token",
            name: "item.supplyToken.name",
            description: "item.supplyToken.description",
            slotType: null
        }
    ],
    // The sample staff grants a skill through equipment rather than permanent learning.
    itemSkills: [{ itemTemplateId: "training-staff", skillId: "player-arcane-strike" }],
    slotTemplates: [
        {
            id: "main-hand",
            type: "hand",
            name: "slot.mainHand.name",
            description: "slot.mainHand.description"
        },
        {
            id: "off-hand",
            type: "hand",
            name: "slot.offHand.name",
            description: "slot.offHand.description"
        },
        {
            id: "head",
            type: "head",
            name: "slot.head.name",
            description: "slot.head.description"
        }
    ],
    // Reuse the game's existing thresholds and add the initial zero-experience level.
    levelThresholds: [
        { level: 1, experience: 0 },
        ...LEVEL_THRESHOLDS.map((experience, index) => ({ level: index + 2, experience }))
    ],
    // Provide complete sample characters so relationships can be queried immediately.
    characters: [
        {
            ...NEUTRAL_ATTRIBUTES,
            id: "example-warrior",
            classId: "warrior",
            name: "character.warrior.name",
            health: 20,
            maxHealth: 20,
            mana: 5,
            maxMana: 5,
            sp: 5,
            maxSp: 5,
            initiative: 1,
            experience: 0,
            strength: 5,
            dexterity: 2
        },
        {
            ...NEUTRAL_ATTRIBUTES,
            id: "example-mage",
            classId: "mage",
            name: "character.mage.name",
            health: 12,
            maxHealth: 12,
            mana: 10,
            maxMana: 10,
            sp: 3,
            maxSp: 3,
            initiative: 1,
            experience: 0,
            intelligence: 5,
            wisdom: 2
        }
    ],
    // Give each sample character its own three equipment positions.
    characterSlots: ["example-warrior", "example-mage"].flatMap((characterId) =>
        ["main-hand", "off-hand", "head"].map((slotId) => ({ characterId, slotId }))
    ),
    // Assign unique copies to their owners, including one already equipped staff.
    itemInstances: [
        {
            id: "example-sword-1",
            itemTemplateId: "iron-sword",
            characterId: "example-warrior",
            slotId: null
        },
        {
            id: "example-staff-1",
            itemTemplateId: "training-staff",
            characterId: "example-mage",
            slotId: "main-hand"
        },
        {
            id: "example-hood-1",
            itemTemplateId: "cloth-hood",
            characterId: "example-mage",
            slotId: null
        },
        {
            id: "example-token-1",
            itemTemplateId: "supply-token",
            characterId: "example-warrior",
            slotId: null
        }
    ],
    // Demonstrate a learned skill independently of class and equipment assignments.
    characterSkills: [{ characterId: "example-warrior", skillId: "player-quick-strike" }]
};
