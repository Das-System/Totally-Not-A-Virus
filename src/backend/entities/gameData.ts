import type { AttributesData, AttributeName } from "./interfaces.ts";

export const ATTRIBUTES: Record<AttributeName, AttributesData> = {
    strength: { description: "attribute.strength.description", value: 0 },
    dexterity: { description: "attribute.dexterity.description", value: 0 },
    intelligence: { description: "attribute.intelligence.description", value: 0 },
    wisdom: { description: "attribute.wisdom.description", value: 0 },
    luck: { description: "attribute.luck.description", value: 0 }
};

export const MAX_LEVEL = 99;

/** Generate cumulative thresholds at twice the speed of Old School RuneScape. */
function createLevelThresholds(): readonly number[] {
    const THRESHOLDS: number[] = [];
    let points = 0;
    for (let level = 1; level < MAX_LEVEL; level += 1) {
        points += Math.floor(level + 300 * 2 ** (level / 7));
        THRESHOLDS.push(Math.floor(points / 8));
    }
    return Object.freeze(THRESHOLDS);
}

// Entry XP for levels 2 through 99; level 1 starts at zero XP.
export const LEVEL_THRESHOLDS: readonly number[] = createLevelThresholds();
