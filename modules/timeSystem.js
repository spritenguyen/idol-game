import { gameState, rivalState } from './gameState.js';
import { savedCharacters, renderSaved } from './characterManager.js';
import { renderCharacterInfo } from './uiHelpers.js';

export function advanceTime(days = 1) {
    gameState.day += days;
    if (gameState.day > 30) {
        gameState.day = 1;
        gameState.month += 1;
        triggerMonthlyEvent();
    }
    localStorage.setItem("gameState", JSON.stringify(gameState));
    showDayBanner();
}

function showDayBanner() {
    const banner = document.getElementById("dayBanner");
    if (!banner) return;
    banner.innerText = `📅 Ngày ${gameState.day} bắt đầu`;
    banner.classList.add("show");
    setTimeout(() => banner.classList.remove("show"), 2200);
}

export function checkContract(idol) {
    if (!idol.contract || idol.contract.status !== "active") return;

    idol.contract.daysRemaining -= 1;
    if (idol.contract.daysRemaining <= 0) {
        idol.contract.status = "expired";
        alert(`Hợp đồng của ${idol.name} đã hết hạn!`);
        renderSaved();
        renderCharacterInfo(idol);
    }
}

export function triggerMonthlyEvent() {
    if (savedCharacters.length === 0) return;

    let topIdol = null;
    let maxFame = -1;
    savedCharacters.forEach(idol => {
        if (idol.career?.fame > maxFame && idol.contract?.status === "active") {
            maxFame = idol.career.fame;
            topIdol = idol;
        }
    });

    if (!topIdol) return;

    if (!gameState.rival) gameState.rival = { power: 50 };

    const rivalFame = gameState.rival.power + Math.random() * 40 + 20;
    const playerScore = topIdol.career.fame + (gameState.reputation * 0.4);

    let html = `<h2>🏆 Lễ trao giải tháng ${gameState.month}</h2>`;

    if (playerScore > rivalFame) {
        gameState.money += 45000;
        gameState.reputation += 18;
        gameState.rival.power += 6;
        topIdol.contract.loyalty = Math.min(100, (topIdol.contract.loyalty || 50) + 12);

        html += `
            <p><strong>Winner: ${topIdol.name}</strong>!</p>
            <p>Đánh bại đối thủ với sức hút vượt trội.</p>
            <p>+45,000$    +18 Reputation    +12 Loyalty</p>
        `;
    } else {
        gameState.reputation = Math.max(0, gameState.reputation - 12);
        gameState.rival.power += 18;

        html += `
            <p>Đối thủ thắng giải tháng này...</p>
            <p>-12 Reputation</p>
        `;
    }

    showMonthlyOverlay(html);

    localStorage.setItem("gameState", JSON.stringify(gameState));
    localStorage.setItem("celebProfiles", JSON.stringify(savedCharacters));
    renderSaved();
}

function showMonthlyOverlay(html) {
    const overlay = document.getElementById("monthlyOverlay");
    const content = document.getElementById("monthlyContent");
    if (!overlay || !content) return;

    content.innerHTML = html;
    overlay.classList.add("show");

    setTimeout(() => {
        overlay.classList.remove("show");
    }, 8000);
}

export function rivalTurn() {
    // Logic đối thủ tăng sức mạnh nhẹ mỗi ngày
    if (gameState.rival) {
        gameState.rival.power += 0.8 + Math.random() * 1.2;
    }
}

export function rivalSabotage() {
    if (Math.random() > 0.85 || savedCharacters.length === 0) return;

    const target = savedCharacters[Math.floor(Math.random() * savedCharacters.length)];
    if (target.career) {
        target.career.fame = Math.max(0, target.career.fame - 5 - Math.floor(Math.random() * 8));
        alert(`Có tin đồn xấu về ${target.name}... Fame giảm nhẹ.`);
        renderSaved();
    }
}

export function triggerScandal(idol) {
    if (Math.random() > 0.12) return;

    idol.career.fame = Math.max(0, idol.career.fame - 15 - Math.floor(Math.random() * 20));
    idol.career.stress += 25;
    alert(`SCANDAL! ${idol.name} dính tin đồn nghiêm trọng → Fame và tinh thần giảm mạnh!`);

    localStorage.setItem("celebProfiles", JSON.stringify(savedCharacters));
    renderSaved();
    renderCharacterInfo(idol);
}