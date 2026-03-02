// ==============================
// IMPORT SERVICES
// ==============================
let isTyping = false;
import { searchWikipedia, getProfile } from './wikiService.js';
import { buildCharacterPrompt } from "./promptBuilder.js";
import { chatWithGemini } from "./geminiService.js";
// ==============================
// DOM ELEMENTS
// ==============================
const searchBtn = document.getElementById("searchBtn");
const searchInput = document.getElementById("searchInput");
const resultsList = document.getElementById("results");
const savedList = document.getElementById("savedList");

const chatBox = document.getElementById("chatBox");
const sendBtn = document.getElementById("sendBtn");
const userMessageInput = document.getElementById("userMessage");

const saveKeyBtn = document.getElementById("saveKeyBtn");
const apiKeyInput = document.getElementById("apiKeyInput");
// ==============================
// STATE
// ==============================
let conversationHistory = [];
let savedCharacters = JSON.parse(localStorage.getItem("celebProfiles")) || [];
savedCharacters.forEach(char => {
    if (!char.contract) {
        char.contract = {
            status: "active",
            daysRemaining: 30,
            loyalty: 50
        };
    }
	if (!char.career) {
        char.career = {
            fame: 0,
            stress: 0
        };
    }
});
localStorage.setItem("celebProfiles", JSON.stringify(savedCharacters));
function getHistoryKey(name) {
    return `chatHistory_${name}`;
}

function loadHistory(name) {
    const data = localStorage.getItem(getHistoryKey(name));
    return data ? JSON.parse(data) : [];
}

function saveHistory(name, history) {
    localStorage.setItem(getHistoryKey(name), JSON.stringify(history));
}
// ==============================
// AGENCY STATE
// ==============================
let agency = JSON.parse(localStorage.getItem("agency"));

if (!agency) {
    agency = {
        level: 1,
		maxSlots: 3
    };
}

const TRAIT_POOL = [
    "Workaholic",
    "Professional",
    "Sensitive",
    "Charismatic",
    "Lazy",
    "Loyal"
];
const RARE_TRAIT_POOL = [
    "Born Superstar",
    "Media Genius",
    "Unbreakable",
    "Scandal Magnet"
];
function assignRareTrait() {

    const chance = Math.random();

    if (chance < 0.10) {   // 10% chance
        return RARE_TRAIT_POOL[
            Math.floor(Math.random() * RARE_TRAIT_POOL.length)
        ];
    }

    return null;
}
// ==============================
// GAME STATE
// ==============================
let gameState = JSON.parse(localStorage.getItem("gameState"));

if (!gameState) {
    gameState = {
        money: 50000,
        reputation: 0,
        day: 1,
        month: 1,
        actionMeter: 0
    };
}

localStorage.setItem("gameState", JSON.stringify(gameState));

localStorage.setItem("playerAgency", JSON.stringify(agency));

function getActiveIdolCount() {
    return savedCharacters.filter(c => c.contract?.status === "active").length;
}
// ==============================
// RIVAL STATE
// ==============================
let rivalState = JSON.parse(localStorage.getItem("rivalState"));

if (!rivalState) {
    rivalState = {
        money: 50000,
        reputation: 0,
		power: 1
    };
}

localStorage.setItem("rivalState", JSON.stringify(rivalState));
// ==============================
// INIT
// ==============================
renderSaved();
apiKeyInput.value = localStorage.getItem("geminiApiKey") || "";
// ==============================
// SEARCH WIKIPEDIA
// ==============================
searchBtn.addEventListener("click", async () => {
    const base = searchInput.value.trim();
	if (!base) return;

	const query = base + " female singer actress idol";
    const results = await searchWikipedia(query);

    resultsList.innerHTML = "";

    results.slice(0, 5).forEach(result => {
        const li = document.createElement("li");
        li.textContent = result.title;

        li.style.cursor = "pointer";

        li.addEventListener("click", async () => {
            const profile = await getProfile(result.title);
            saveCharacter(profile);
        });

        resultsList.appendChild(li);
    });
});
// ==============================
// SAVE CHARACTER
// ==============================
function assignTraits() {
    const shuffled = [...TRAIT_POOL].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, 2);
}

function saveCharacter(profile) {
	if (getActiveIdolCount() >= agency.maxSlots) {
    alert(`Agency full! Max slots: ${agency.maxSlots}. Release someone first.`);
    return;
	}
	
    if (savedCharacters.some(c => c.name === profile.name)) {
        alert("Character already saved!");
        return;
    }

    // Chuẩn hóa structure
    const newIdol = {
    ...profile,
    contract: {
        status: "active",
        daysRemaining: 30,
        loyalty: 50
    },
    career: {
        fame: 0,
        stress: 0
    },
    traits: assignTraits(),
	rareTrait: assignRareTrait()
};

    savedCharacters.push(newIdol);
    localStorage.setItem("celebProfiles", JSON.stringify(savedCharacters));
    renderSaved();
}

function renderSaved() {
    savedList.innerHTML = "";
	const moneyDisplay = document.createElement("div");
	moneyDisplay.innerHTML = `
	
	<h3>💰 Money: $${gameState.money.toLocaleString()}</h3>
	<h4>⭐ Reputation: ${gameState.reputation}</h4>
	<h4>📅 Day ${gameState.day} - Month ${gameState.month}</h4>
	<h4>⏳ Action Meter: ${gameState.actionMeter}/5</h4>
	`;
	savedList.appendChild(moneyDisplay);
	const rivalDisplay = document.createElement("div");
	rivalDisplay.innerHTML = `
    <h4>🏢 Rival Company</h4>
	<h4>⚡ Power: ${gameState.rival?.power || 50}</h4>
    💰 $${rivalState.money.toLocaleString()} 
    | ⭐ Rep: ${rivalState.reputation}
	`;
	savedList.appendChild(rivalDisplay);
    savedCharacters
    .filter(char => char.contract?.status === "active")
    .forEach(char => {
        const li = document.createElement("li");
        li.innerHTML = `<strong>${char.name}</strong><br>${char.summary.substring(0, 100)}...`;
        li.style.cursor = "pointer";

        li.addEventListener("click", () => {
            localStorage.setItem("selectedCharacter", JSON.stringify(char));

            conversationHistory = loadHistory(char.name);
            chatBox.innerHTML = "";

            conversationHistory.forEach(m => {
                appendMessage(m.role, m.content);
            });

            renderCharacterInfo(char);
        });

        savedList.appendChild(li);
    });
	// Released idols
	const released = savedCharacters.filter(c => c.contract?.status === "released");

	if (released.length > 0) {
    const title = document.createElement("h4");
    title.innerText = "Released Idols";
    savedList.appendChild(title);

    released.forEach(char => {
        const li = document.createElement("li");
        li.innerHTML = `<strong>${char.name}</strong> (Released)`;
        li.style.cursor = "pointer";

        li.addEventListener("click", () => {
            recruitIdol(char.name);
        });

        savedList.appendChild(li);
    });
	}
	
	const upgradeBtn = document.createElement("button");
	upgradeBtn.innerText = "Upgrade Agency (+2 Slots)";
	upgradeBtn.addEventListener("click", upgradeAgency);
	savedList.appendChild(upgradeBtn);
}

function upgradeAgency() {

    const cost = agency.level * 30000;

    if (gameState.money < cost) {
        alert(`Not enough money! Need $${cost.toLocaleString()}`);
        return;
    }

    gameState.money -= cost;

    agency.level += 1;
    agency.maxSlots += 2;

    localStorage.setItem("playerAgency", JSON.stringify(agency));
    localStorage.setItem("gameState", JSON.stringify(gameState));

    alert(`Agency upgraded! Level ${agency.level}. Slots: ${agency.maxSlots} (-$${cost.toLocaleString()})`);
    renderSaved();
}

function recruitIdol(name) {

    if (getActiveIdolCount() >= agency.maxSlots) {
        alert(`Agency full! Max slots: ${agency.maxSlots}. Release someone first.`);
        return;
    }

    const idol = savedCharacters.find(c => c.name === name);
    if (!idol) return;

    idol.contract.status = "active";
    idol.contract.loyalty = 40;

    localStorage.setItem("celebProfiles", JSON.stringify(savedCharacters));
    alert(`${name} has rejoined your agency.`);
    renderSaved();
}

function renderCharacterInfo(char) {
    const container = document.getElementById("characterInfo");

    container.innerHTML = `
        ${char.image ? `<img src="${char.image}">` : ""}
        <h2>${char.name}</h2>
        <p>${char.summary}</p>
        <p><strong>Contract:</strong> ${char.contract?.status || "unknown"}</p>
		<p><strong>Days Left:</strong> ${char.contract?.daysRemaining}</p>
		<p><strong>Loyalty:</strong> ${char.contract?.loyalty}</p>
		<p><strong>Traits:</strong> ${char.traits ? char.traits.join(", ") : "None"}</p>
		<p><strong>Rare:</strong> ${char.rareTrait ? "👑 " + char.rareTrait : "None"}</p>
        <button id="releaseBtn">Release Idol</button>
		<button id="restBtn">Let Idol Rest</button>
		<button id="photoBtn">Photoshoot</button>
		<button id="tvBtn">TV Show</button>
		<button id="tourBtn">World Tour</button>
		<button id="prBtn">PR Campaign</button>
		<button id="apologyBtn">Public Apology</button>
        <a href="${char.url}" target="_blank">View Wiki</a>
    `;

    const releaseBtn = document.getElementById("releaseBtn");
	const restBtn = document.getElementById("restBtn");
	document.getElementById("photoBtn").addEventListener("click", () => {
    startProject(char.name, "photo");
	});

	document.getElementById("tvBtn").addEventListener("click", () => {
    startProject(char.name, "tv");
	});

	document.getElementById("tourBtn").addEventListener("click", () => {
    startProject(char.name, "tour");
	});
	document.getElementById("prBtn").addEventListener("click", () => {
    startProject(char.name, "pr");
	});

	document.getElementById("apologyBtn").addEventListener("click", () => {
    startProject(char.name, "apology");
	});
	if (char.career?.stress <= 0) {
    restBtn.disabled = true;
	}

	restBtn.addEventListener("click", () => {
    restIdol(char.name);
	});
    if (char.contract?.status !== "active") {
        releaseBtn.disabled = true;
        releaseBtn.innerText = "Already Released";
    }

    releaseBtn.addEventListener("click", () => {
        releaseIdol(char.name);
    });
}

function releaseIdol(name) {

    const idol = savedCharacters.find(c => c.name === name);
    if (!idol) return;

    idol.contract.status = "released";

    localStorage.setItem("celebProfiles", JSON.stringify(savedCharacters));

    alert(`${name} has been released from your agency.`);

    document.getElementById("characterInfo").innerHTML = "<p>Select a character</p>";
    chatBox.innerHTML = "";

    renderSaved();
}

function checkContract(idol) {

    if (idol.contract.daysRemaining > 0) return;

    const loyalty = idol.contract.loyalty;
	if (idol.traits?.includes("Loyal")) {
    idol.contract.loyalty += 2;
	}
    let renew = false;

    if (loyalty > 60) {
        renew = true;
    } 
    else if (loyalty >= 40) {
        renew = Math.random() < 0.5;
    } 
    else {
        renew = false;
    }

    if (renew) {
        idol.contract.daysRemaining = 30;
        idol.contract.loyalty += 5;
        if (idol.contract.loyalty > 100) idol.contract.loyalty = 100;

        alert(`${idol.name} renewed her contract!`);
    } else {
        idol.contract.status = "released";
        alert(`${idol.name} left your agency due to contract expiration.`);
    }

    localStorage.setItem("celebProfiles", JSON.stringify(savedCharacters));
}

function restIdol(name) {

    const idol = savedCharacters.find(c => c.name === name);
    if (!idol) return;

    if (!idol.career) return;

    idol.career.stress -= 20;

    if (idol.career.stress < 0) {
        idol.career.stress = 0;
    }

    localStorage.setItem("celebProfiles", JSON.stringify(savedCharacters));

    alert(`${name} has rested and reduced stress.`);

    renderCharacterInfo(idol);
}

function startProject(name, type) {

    const idol = savedCharacters.find(c => c.name === name);
    if (!idol || !idol.career) return;

    let fameGain = 0;
    let stressGain = 0;
    let reward = 0;

    switch (type) {
        case "photo":
            fameGain = 10;
            stressGain = 10;
            reward = 5000;
            break;
        case "tv":
            fameGain = 20;
            stressGain = 20;
            reward = 15000;
            break;
        case "tour":
            fameGain = 50;
            stressGain = 40;
            reward = 100000;
            break;
		case "pr":
			fameGain = 0;
			stressGain = 10;
			reward = -20000; // cost
			break;

		case "apology":
			fameGain = 0;
			stressGain = 5;
			reward = -10000; // cost
			break;	
    }
	// ===== TRAIT MODIFIERS =====
	if (idol.traits?.includes("Charismatic")) {
    fameGain = Math.floor(fameGain * 1.2);
	}
	if (idol.rareTrait === "Born Superstar") {
    fameGain = Math.floor(fameGain * 1.5);
	}	
	if (idol.rareTrait === "Unbreakable") {
    stressGain = Math.floor(stressGain * 0.5);
	}
	if (idol.traits?.includes("Workaholic")) {
    stressGain = Math.floor(stressGain * 1.5);
	}
	
    if (idol.career.stress >= 90) {
        alert(`${idol.name} is too stressed for this project.`);
        return;
    }

    // Success calculation
    let successRate = 50 + (idol.career.fame / 20);
	if (idol.rareTrait === "Media Genius") {
    successRate += 20;
	}
	if (idol.traits?.includes("Professional")) {
    successRate += 10;
	}

	if (idol.traits?.includes("Lazy")) {
    successRate -= 10;
	}
	// Loyalty modifier
	if (idol.contract.loyalty >= 80) {
    successRate += 10;
	} else if (idol.contract.loyalty < 40) {
    successRate -= 10;
	}

	// Clamp	
	if (successRate > 90) successRate = 90;
	if (successRate < 10) successRate = 10;

    const roll = Math.random() * 100;
	// ===== PR LOGIC =====
	if (type === "pr") {

    if (gameState.money < 20000) {
        alert("Not enough money for PR Campaign!");
        return;
    }

    gameState.money -= 20000;
    idol.career.stress += 10;
    gameState.reputation += 15;
    idol.contract.loyalty += 5;

    if (idol.contract.loyalty > 100) idol.contract.loyalty = 100;

    alert("📢 PR Campaign successful! Reputation +15");

    
	advanceTime(2); // project tốn 2 time points
    checkContract(idol);

    localStorage.setItem("celebProfiles", JSON.stringify(savedCharacters));
    localStorage.setItem("gameState", JSON.stringify(gameState));

    renderCharacterInfo(idol);
    renderSaved();
    return;
	}

	if (type === "apology") {

    if (gameState.money < 10000) {
        alert("Not enough money for Public Apology!");
        return;
    }

    gameState.money -= 10000;
    idol.career.stress += 5;

    if (Math.random() < 0.6) {
        gameState.reputation += 10;
        alert("🙏 Apology accepted! Reputation +10");
    } else {
        gameState.reputation -= 5;
        alert("❌ Apology backfired! Reputation -5");
    }

    
    checkContract(idol);

    localStorage.setItem("celebProfiles", JSON.stringify(savedCharacters));
    localStorage.setItem("gameState", JSON.stringify(gameState));

    renderCharacterInfo(idol);
    renderSaved();
    return;
}

    if (roll <= successRate) {
        // SUCCESS
        idol.career.fame += fameGain;
        idol.career.stress += stressGain;

        gameState.money += reward;
        gameState.reputation += Math.floor(fameGain / 5);

        alert(`✅ Project success! Earned $${reward.toLocaleString()}`);
    } else {
        // FAIL
        idol.career.stress += stressGain;
        gameState.reputation -= 5;
		if (gameState.reputation < 0) gameState.reputation = 0;
        alert(`❌ Project failed! Reputation -5`);
    }	
	
    // Clamp values
    if (idol.career.stress > 100) idol.career.stress = 100;
    if (idol.career.fame > 1000) idol.career.fame = 1000;
	
	// Giảm ngày contract
	
	// Immediate leave chance if loyalty too low
	if (idol.contract.loyalty <= 15) {
    if (Math.random() < 0.2) {
        idol.contract.status = "released";
        alert(`${idol.name} left your agency due to extremely low loyalty!`);
    }
	}
	// Check contract hết hạn
	checkContract(idol);
    localStorage.setItem("celebProfiles", JSON.stringify(savedCharacters));
    localStorage.setItem("gameState", JSON.stringify(gameState));
	rivalTurn();
	rivalSabotage();
	triggerScandal(idol);
    renderCharacterInfo(idol);
    renderSaved();
}

function rivalTurn() {

    const rivalPower = 1 + (gameState.reputation / 50);

    const successRate = 50 + (rivalState.reputation / 20);
    const roll = Math.random() * 100;

    if (roll <= successRate) {
        const gain = Math.floor(10000 * rivalPower);
        rivalState.money += gain;
        rivalState.reputation += 5;
    } else {
        rivalState.reputation -= 3;
    }

    if (rivalState.reputation < 0) rivalState.reputation = 0;

    // NEW: rival slowly grows stronger
    rivalState.power += 0.05;
    if (rivalState.power > 10) rivalState.power = 10;

    localStorage.setItem("rivalState", JSON.stringify(rivalState));
}

function findRivalTarget() {

    if (savedCharacters.length === 0) return null;

    let highestScore = 0;
    let target = null;

    savedCharacters.forEach(idol => {

        if (!idol.contract || idol.contract.status !== "active") return;

        const fameFactor = idol.career.fame * 0.5;
        const loyaltyFactor = (100 - idol.contract.loyalty) * 0.3;
        const reputationFactor = gameState.reputation * 0.2;

        const threatScore = fameFactor + loyaltyFactor + reputationFactor;

        if (threatScore > highestScore) {
            highestScore = threatScore;
            target = idol;
        }
    });

    return target;
}

function rivalSabotage() {

    const target = findRivalTarget();
    if (!target) return;

    // Rival chỉ bắt đầu aggressive khi reputation > 50
    if (gameState.reputation < 50) return;

    let sabotageChance = 15 + (rivalState.power * 5);

    if (sabotageChance > 50) sabotageChance = 50;

    if (Math.random() * 100 > sabotageChance) return;

    // Sabotage effect scale
    const damage = 5 + rivalState.power * 2;

    target.career.fame -= damage;
    target.contract.loyalty -= damage;
    gameState.reputation -= Math.floor(damage / 2);

    if (target.career.fame < 0) target.career.fame = 0;
    if (target.contract.loyalty < 0) target.contract.loyalty = 0;
    if (gameState.reputation < 0) gameState.reputation = 0;

    alert(`⚔ Rival attacked ${target.name}!
Fame -${damage}
Loyalty -${damage}`);
}

function triggerScandal(idol) {

    if (idol.career.stress < 80) return;

    // Chance scale theo stress
    let scandalChance = (idol.career.stress - 70) * 2; 
    // 80 stress = 20%
    // 90 stress = 40%
    // 100 stress = 60%

    if (scandalChance > 60) scandalChance = 60;
	if (idol.rareTrait === "Scandal Magnet") {
    scandalChance *= 2;
	}
    const roll = Math.random() * 100;

    if (roll > scandalChance) return;

    // SCANDAL TRIGGERED
    idol.career.fame -= 10;
    let loyaltyLoss = 15;
	if (idol.traits?.includes("Sensitive")) {
    loyaltyLoss += 10;
	}
	idol.contract.loyalty -= loyaltyLoss;
    gameState.reputation -= 15;
    idol.career.stress -= 20;

    if (idol.career.fame < 0) idol.career.fame = 0;
    if (idol.contract.loyalty < 0) idol.contract.loyalty = 0;
    if (gameState.reputation < 0) gameState.reputation = 0;
    if (idol.career.stress < 0) idol.career.stress = 0;

    alert(`🔥 SCANDAL! 
${idol.name} got involved in controversy!
Reputation -15 | Loyalty -15 | Fame -10`);
}
// ==============================
// TIME ENGINE v1
// ==============================

function advanceTime(amount) {
    gameState.actionMeter += amount;

    if (gameState.actionMeter >= 5) {
        nextDay();
        gameState.actionMeter = 0;
    }

    localStorage.setItem("gameState", JSON.stringify(gameState));
}

function nextDay() {

    gameState.day += 1;
	checkWeeklyEvent();
    if (gameState.day > 30) {
        gameState.day = 1;
        gameState.month += 1;
		triggerMonthlyEvent();
    }

    // ===== CONTRACT COUNTDOWN =====
    savedCharacters.forEach(idol => {
        if (idol.contract?.status === "active") {
            idol.contract.daysRemaining -= 1;
            checkContract(idol);
        }
    });

    // ===== DAILY EFFECTS =====
    rivalTurn();

    // Stress decay nhẹ mỗi ngày
    savedCharacters.forEach(idol => {
        if (idol.career?.stress > 0) {
            idol.career.stress -= 5;
            if (idol.career.stress < 0) idol.career.stress = 0;
        }
    });

    showDayBanner();

    localStorage.setItem("celebProfiles", JSON.stringify(savedCharacters));
    localStorage.setItem("gameState", JSON.stringify(gameState));

    renderSaved();
}

function checkWeeklyEvent() {

    if (gameState.day % 7 !== 0) return;

    const roll = Math.random();

    if (roll < 0.33) {
        gameState.money += 20000;
        showEventBanner("📈 Weekly Trend Boost! +$20,000");
    }
    else if (roll < 0.66) {
        gameState.reputation += 10;
        showEventBanner("🌟 Weekly Media Spotlight! Reputation +10");
    }
    else {
        savedCharacters.forEach(idol => {
            if (idol.contract?.status === "active") {
                idol.contract.loyalty += 5;
                if (idol.contract.loyalty > 100) idol.contract.loyalty = 100;
            }
        });
        showEventBanner("💖 Fan Support Week! Loyalty +5 (All Idols)");
    }

    localStorage.setItem("gameState", JSON.stringify(gameState));
}

function triggerMonthlyEvent() {
    console.log("MONTHLY EVENT TRIGGERED");

    if (!savedCharacters || savedCharacters.length === 0) return;

    // Tìm idol có fame cao nhất
    let topIdol = savedCharacters.reduce((best, idol) => {
        const fame = idol.career?.fame || 0;
        const bestFame = best ? (best.career?.fame || 0) : 0;
        return fame > bestFame ? idol : best;
    }, null);

    if (!topIdol) return;

    if (!gameState.rival) gameState.rival = { power: 50 };

    const rivalIdol = generateRivalIdol();
    const playerScore = (topIdol.career?.fame || 0) + (gameState.reputation * 0.5);
    const rivalScore = rivalIdol.fame;

    let resultHTML = `<h2>🏆 MONTH ${gameState.month} AWARD SHOW</h2>`;

    if (playerScore > rivalScore) {
        gameState.money += 50000;
        gameState.reputation += 20;
        gameState.rival.power += 5;

        if (topIdol.contract?.loyalty !== undefined) {
            topIdol.contract.loyalty = Math.min(100, topIdol.contract.loyalty + 10);
        }

        resultHTML += `
            <p>✨ <strong>Winner: ${topIdol.name}</strong></p>
            <p>🎤 Defeated: ${rivalIdol.name}</p>
            <p>+ $50,000</p>
            <p>+20 Reputation</p>
        `;
    } else {
        gameState.reputation = Math.max(0, gameState.reputation - 10);
        gameState.rival.power += 15;

        resultHTML += `
            <p>💀 Winner: ${rivalIdol.name}</p>
            <p>Rival Fame: ${Math.floor(rivalIdol.fame)}</p>
            <p>-10 Reputation</p>
        `;
    }

    escalateRival();
    showMonthlyOverlay(resultHTML);

    localStorage.setItem("gameState", JSON.stringify(gameState));
    localStorage.setItem("celebProfiles", JSON.stringify(savedCharacters));
}

function showMonthlyOverlay(html) {

    const overlay = document.getElementById("monthlyOverlay");
    const content = document.getElementById("monthlyContent");

    content.innerHTML = html;

    overlay.classList.add("show");

    setTimeout(() => {
        overlay.classList.remove("show");
    }, 3000);
}

function escalateRival() {

    if (!gameState.rival)
        gameState.rival = { power: 50 };
		gameState.rival.power += 5;
}

function generateRivalIdol() {

    const names = [
        "Aria Blaze",
        "Luna V",
        "Mika Storm",
        "Nova Ray",
        "Iris K",
        "Sora Min",
        "Evelyn Star"
    ];

    const randomName = names[Math.floor(Math.random() * names.length)];

    if (!gameState.rival)
        gameState.rival = { power: 50 };

    return {
        name: randomName,
        fame: gameState.rival.power + Math.random() * 30
    };
}

function showDayBanner() {

    const banner = document.getElementById("dayBanner");

    banner.innerText = `📅 Day ${gameState.day} Begins`;
    banner.classList.add("show");

    setTimeout(() => {
        banner.classList.remove("show");
    }, 2000);
}

function showEventBanner(text) {

    const banner = document.getElementById("dayBanner");

    banner.innerText = text;
    banner.classList.add("show");

    setTimeout(() => {
        banner.classList.remove("show");
    }, 2500);
}
// ==============================
// CHAT UI
// ==============================
function appendMessage(role, text) {
    const div = document.createElement("div");

    if (role === "user") {
        div.className = "chat-bubble-user";
    } else {
        div.className = "chat-bubble-ai";
    }

    div.innerText = text;
    chatBox.appendChild(div);
    chatBox.scrollTop = chatBox.scrollHeight;
}

function showTypingIndicator() {
    const div = document.createElement("div");
    div.className = "typing-bubble";
    div.id = "typingIndicator";

    div.innerHTML = `
        <div class="typing-dot"></div>
        <div class="typing-dot"></div>
        <div class="typing-dot"></div>
    `;

    chatBox.appendChild(div);
    chatBox.scrollTop = chatBox.scrollHeight;
}

function removeTypingIndicator() {
    const typing = document.getElementById("typingIndicator");
    if (typing) typing.remove();
}

function typeWriterEffect(text) {
    return new Promise(resolve => {

        const div = document.createElement("div");
        div.className = "chat-bubble-ai";
        chatBox.appendChild(div);

        let index = 0;

        const interval = setInterval(() => {
            div.innerText += text[index];
            index++;
            chatBox.scrollTop = chatBox.scrollHeight;

            if (index >= text.length) {
                clearInterval(interval);
                resolve();
            }
        }, 15); // tốc độ gõ
    });
}
// ==============================
// SEND CHAT FUNCTION
// ==============================
async function handleSend() {
	
	
	if (isTyping) return;
    const selected = JSON.parse(localStorage.getItem("selectedCharacter"));
	if (!selected) {
    alert("Chưa chọn nhân vật");
    return;
	}

	const message = userMessageInput.value.trim();
	const profile = savedCharacters.find(c => c.name === selected.name);
    if (!profile) {
        alert("Chưa chọn nhân vật");
        return;
    }
	if (profile.contract?.status !== "active") {
    alert("This idol is no longer under your agency.");
    return;
	}
	
    if (!message) return;

    sendBtn.disabled = true;

    appendMessage("user", message);
    userMessageInput.value = "";

    conversationHistory.push({ role: "user", content: message });

    const recentHistory = conversationHistory.slice(-10);
	if (profile.career?.stress >= 100) {
    alert(`${profile.name} is too stressed to continue. Let her rest.`);
    sendBtn.disabled = false;   // ✅ thêm dòng này
    return;
	}
    const fullPrompt = buildCharacterPrompt(
        profile,
        recentHistory.map(m => `${m.role}: ${m.content}`).join("\n")
    );
	
	isTyping = true;
	showTypingIndicator();
    try {
        const rawReply = await chatWithGemini(fullPrompt);

		let reply = rawReply;
		let timeImpact = 0;

		try {
		const parsed = JSON.parse(rawReply);
		reply = parsed.reply || rawReply;
		timeImpact = parsed.timeImpact || 0;
		} catch {
		// nếu không phải JSON, giữ nguyên
		}

		advanceTime(1 + timeImpact); // chat base = 1
		removeTypingIndicator();
        await typeWriterEffect(reply);

        conversationHistory.push({ role: "ai", content: reply });
        saveHistory(profile.name, conversationHistory);
		// Each chat costs 1 contract day		
		checkContract(profile);
		// Update selectedCharacter trong localStorage
		localStorage.setItem("selectedCharacter", JSON.stringify(profile));
		localStorage.setItem("celebProfiles", JSON.stringify(savedCharacters));
		// Re-render UI ngay lập tức
		renderCharacterInfo(profile);
		renderSaved();
		} 
		catch (err) {
        appendMessage("ai", "⚠️ Gemini API error");
		} 
		finally {
		isTyping = false;
        sendBtn.disabled = false;
		}
}
// ==============================
// EVENT LISTENERS
// ==============================
sendBtn.addEventListener("click", handleSend);

userMessageInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
        e.preventDefault();
        handleSend();
    }
});
// ==============================
// SAVE GEMINI API KEY
// ==============================
saveKeyBtn.addEventListener("click", () => {
    localStorage.setItem("geminiApiKey", apiKeyInput.value.trim());
    alert("API Key Saved!");
});