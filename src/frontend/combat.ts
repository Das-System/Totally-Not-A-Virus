let playerInv
let playerStats
let gameRound = 0
let monsters: Array<monster>

export function startRound(round: number) {
    monsters = api_get(get_Monster(round));
    api_get(playerStats);
    api_get(playerInv);
}

export function playerHit(damage: number) {
    monsters[0].health = - damage;
    battleLoop()
}

export function battleLoop() {
    if (monsters.length > 0) {
        monsters.forEach(monster => {
            playerStats.health = - monster.damage
        });
    }
    endRound();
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
