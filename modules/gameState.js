export let gameState = {};
export let rivalState = {};
export let agency = {};

const TRAIT_POOL = ["Workaholic","Professional","Sensitive","Charismatic","Lazy","Loyal"];
const RARE_TRAIT_POOL = ["Born Superstar","Media Genius","Unbreakable","Scandal Magnet"];

export function initGameState() {
    // Game State
    gameState = JSON.parse(localStorage.getItem("gameState")) || {
        money: 50000, reputation: 0, day: 1, month: 1, actionMeter: 0
    };
    localStorage.setItem("gameState", JSON.stringify(gameState));

    // Agency
    agency = JSON.parse(localStorage.getItem("agency")) || { level: 1, maxSlots: 3 };
    localStorage.setItem("playerAgency", JSON.stringify(agency));

    // Rival
    rivalState = JSON.parse(localStorage.getItem("rivalState")) || {
        money: 50000, reputation: 0, power: 1
    };
    localStorage.setItem("rivalState", JSON.stringify(rivalState));
}

export function getActiveIdolCount(savedCharacters) {
    return savedCharacters.filter(c => c.contract?.status === "active").length;
}