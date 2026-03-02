import { gameState } from './gameState.js';
import { savedCharacters, renderSaved } from './characterManager.js';
import { advanceTime, checkContract, rivalTurn, rivalSabotage, triggerScandal } from './timeSystem.js';
import { renderCharacterInfo } from './uiHelpers.js';

export function restIdol(name) {
    const idol = savedCharacters.find(c => c.name === name);
    if (!idol || !idol.career) return;

    idol.career.stress = Math.max(0, idol.career.stress - 30);
    alert(`${name} đã nghỉ ngơi. Stress giảm đáng kể.`);
    
    localStorage.setItem("celebProfiles", JSON.stringify(savedCharacters));
    renderCharacterInfo(idol);
    renderSaved();
}

export function startProject(name, type) {
    const idol = savedCharacters.find(c => c.name === name);
    if (!idol || !idol.career) return alert("Không tìm thấy idol");

    if (idol.career.stress >= 90) {
        return alert(`${idol.name} đang quá căng thẳng, không thể làm việc tiếp!`);
    }

    let fameGain = 0, stressGain = 0, moneyReward = 0, baseSuccess = 60;
    let projectName = "";

    switch (type) {
        case "photo":
            projectName = "Chụp ảnh tạp chí";
            fameGain = 8 + Math.floor(Math.random() * 8);
            stressGain = 10 + Math.floor(Math.random() * 10);
            moneyReward = 4000 + Math.floor(Math.random() * 3000);
            baseSuccess = 75;
            break;
        case "tv":
            projectName = "Xuất hiện talkshow";
            fameGain = 15 + Math.floor(Math.random() * 15);
            stressGain = 18 + Math.floor(Math.random() * 12);
            moneyReward = 12000 + Math.floor(Math.random() * 8000);
            baseSuccess = 65;
            break;
        case "tour":
            projectName = "Mini fanmeeting / Concert nhỏ";
            fameGain = 35 + Math.floor(Math.random() * 25);
            stressGain = 35 + Math.floor(Math.random() * 20);
            moneyReward = 60000 + Math.floor(Math.random() * 40000);
            baseSuccess = 50;
            break;
        case "pr":
            projectName = "Chiến dịch PR tích cực";
            fameGain = 5 + Math.floor(Math.random() * 10);
            stressGain = 8;
            moneyReward = -15000;
            baseSuccess = 85;
            break;
        case "apology":
            projectName = "Phát ngôn xin lỗi công khai";
            fameGain = -5 + Math.floor(Math.random() * 10);
            stressGain = 12;
            moneyReward = -8000;
            baseSuccess = 90;
            break;
        default:
            return;
    }

    // Trait & Rare Trait modifiers
    if (idol.traits.includes("Charismatic")) fameGain = Math.floor(fameGain * 1.15);
    if (idol.traits.includes("Professional")) baseSuccess += 10;
    if (idol.traits.includes("Lazy")) fameGain = Math.floor(fameGain * 0.8);
    if (idol.rareTrait === "Born Superstar") fameGain = Math.floor(fameGain * 1.4);
    if (idol.rareTrait === "Unbreakable") stressGain = Math.floor(stressGain * 0.6);
    if (idol.rareTrait === "Scandal Magnet") {
        if (Math.random() < 0.25) {
            triggerScandal(idol);
        }
    }

    const roll = Math.random() * 100;
    const success = roll <= baseSuccess;

    if (success) {
        idol.career.fame += fameGain;
        gameState.money += moneyReward;
        alert(`Thành công! ${projectName} → +${fameGain} Fame, +$${moneyReward.toLocaleString()}`);
    } else {
        fameGain = Math.floor(fameGain * 0.4);
        idol.career.fame += fameGain;
        gameState.money += Math.floor(moneyReward * 0.3);
        alert(`Thất bại nhẹ... ${projectName} → +${fameGain} Fame (thấp hơn dự kiến)`);
    }

    idol.career.stress += stressGain;
    if (idol.career.stress > 100) idol.career.stress = 100;

    advanceTime(1);
    checkContract(idol);
    rivalTurn();
    if (Math.random() < 0.15) rivalSabotage();

    localStorage.setItem("gameState", JSON.stringify(gameState));
    localStorage.setItem("celebProfiles", JSON.stringify(savedCharacters));

    renderCharacterInfo(idol);
    renderSaved();
}