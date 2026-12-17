import type { UUID } from "crypto";

let player
let gameRound = 0
let monsters: Array<monster>

export function startRound(round: number) {
    monsters = api_get(get_Monster(round));
    api_get(playerStats);
    api_get(playerInv);
}

export function Combat(id: string, monstrID: UUID) {
    let nextState = api_get(id, monstrID)
    playMonsterAni(nextState.monsters)
    monsters = nextState.monsters
    playPlayerAni(nextState.player)
    player = nextState.player
}

export function endRound() {
    api_post(playerStats);
    api_post(playerInv);
    gameRound++;

    if (playerStats.health > 0) {
        startRound(gameRound);
    } else {
        gameEnd();
    }

}
