import { gameState, agency, getActiveIdolCount, rivalState } from './gameState.js';
import { renderCharacterInfo } from './uiHelpers.js';
import { searchWikipedia, getProfile } from './services/wikiService.js';
export let savedCharacters = JSON.parse(localStorage.getItem("celebProfiles")) || [];

savedCharacters.forEach(char => {
    if (!char.contract) {
        char.contract = { status: "active", daysRemaining: 30, loyalty: 50 };
    }
    if (!char.career) {
        char.career = { fame: 0, stress: 0 };
    }
});
localStorage.setItem("celebProfiles", JSON.stringify(savedCharacters));

const TRAIT_POOL = ["Workaholic","Professional","Sensitive","Charismatic","Lazy","Loyal"];
const RARE_TRAIT_POOL = ["Born Superstar","Media Genius","Unbreakable","Scandal Magnet"];

function assignTraits() {
    const shuffled = [...TRAIT_POOL].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, 2);
}

function assignRareTrait() {
    if (Math.random() < 0.10) {
        return RARE_TRAIT_POOL[Math.floor(Math.random() * RARE_TRAIT_POOL.length)];
    }
    return null;
}

export function saveCharacter(profile) {
    if (getActiveIdolCount(savedCharacters) >= agency.maxSlots) {
        alert(`Agency full! Max slots: ${agency.maxSlots}. Release someone first.`);
        return;
    }
    if (savedCharacters.some(c => c.name === profile.name)) {
        alert("Character already saved!");
        return;
    }

    const newIdol = {
        ...profile,
        contract: { status: "active", daysRemaining: 30, loyalty: 50 },
        career: { fame: 0, stress: 0 },
        traits: assignTraits(),
        rareTrait: assignRareTrait()
    };

    savedCharacters.push(newIdol);
    localStorage.setItem("celebProfiles", JSON.stringify(savedCharacters));
    renderSaved();
}

export function renderSaved() {
    const savedList = document.getElementById("savedList");
    savedList.innerHTML = "";

    // Money & Game Info
    const moneyDisplay = document.createElement("div");
    moneyDisplay.innerHTML = `
        <h3>💰 Money: $${gameState.money.toLocaleString()}</h3>
        <h4>⭐ Reputation: ${gameState.reputation}</h4>
        <h4>📅 Day ${gameState.day} - Month ${gameState.month}</h4>
        <h4>⏳ Action Meter: ${gameState.actionMeter}/5</h4>
    `;
    savedList.appendChild(moneyDisplay);

    // Rival
    const rivalDisplay = document.createElement("div");
    rivalDisplay.innerHTML = `
        <h4>🏢 Rival Company</h4>
        <h4>⚡ Power: ${gameState.rival?.power || 50}</h4>
        💰 $${rivalState.money.toLocaleString()} | ⭐ Rep: ${rivalState.reputation}
    `;
    savedList.appendChild(rivalDisplay);

	// Agency Info + Upgrade Button
    let agencyDisplay = savedList.querySelector('#agency-display');  // Tìm xem đã có chưa
	if (!agencyDisplay) {
    agencyDisplay = document.createElement("div");
    agencyDisplay.id = "agency-display";  // Gán ID để lần sau tìm thấy
    agencyDisplay.innerHTML = `
        <h4>🏢 Your Agency (Level ${agency.level})</h4>
        <p>Max Idols: ${agency.maxSlots}</p>
    `;
    
	} else {
    // Chỉ update nội dung nếu đã tồn tại
    agencyDisplay.querySelector('h4').textContent = `🏢 Your Agency (Level ${agency.level})`;
    agencyDisplay.querySelector('p').textContent = `Max Idols: ${agency.maxSlots}`;
}
    // Active idols
    savedCharacters.filter(c => c.contract?.status === "active").forEach(char => {
        const li = document.createElement("li");
        li.innerHTML = `<strong>${char.name}</strong><br>${char.summary.substring(0, 100)}...`;
        li.style.cursor = "pointer";
        li.addEventListener("click", () => {
            localStorage.setItem("selectedCharacter", JSON.stringify(char));
            loadAndRenderChat(char.name);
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
            li.addEventListener("click", () => recruitIdol(char.name));
            savedList.appendChild(li);
        });
    }

    // Upgrade button
    const upgradeBtn = document.createElement("button");
    upgradeBtn.textContent = "🔼 Upgrade Agency";
    upgradeBtn.style.background = "#10b981";  // Màu xanh để nổi
    upgradeBtn.addEventListener("click", upgradeAgency);
    agencyDisplay.appendChild(upgradeBtn);
    savedList.appendChild(agencyDisplay);
}

export function upgradeAgency() {
    const cost = agency.level * 30000;
    if (gameState.money < cost) return alert(`Not enough money! Need $${cost.toLocaleString()}`);

    gameState.money -= cost;
    agency.level += 1;
    agency.maxSlots += 2;

    localStorage.setItem("gameState", JSON.stringify(gameState));
    localStorage.setItem("playerAgency", JSON.stringify(agency));
    alert(`Agency upgraded! Level ${agency.level}. Slots: ${agency.maxSlots}`);
    renderSaved();
}

export function recruitIdol(name) {
    if (getActiveIdolCount(savedCharacters) >= agency.maxSlots) {
        return alert(`Agency full! Max slots: ${agency.maxSlots}`);
    }
    const idol = savedCharacters.find(c => c.name === name);
    if (!idol) return;
    idol.contract.status = "active";
    idol.contract.loyalty = 40;
    localStorage.setItem("celebProfiles", JSON.stringify(savedCharacters));
    alert(`${name} has rejoined your agency.`);
    renderSaved();
}

export function releaseIdol(name) {
    const idol = savedCharacters.find(c => c.name === name);
    if (!idol) return;
    idol.contract.status = "released";
    localStorage.setItem("celebProfiles", JSON.stringify(savedCharacters));
    alert(`${name} has been released.`);
    document.getElementById("characterInfo").innerHTML = "<p>Select a character</p>";
    renderSaved();
}

function loadAndRenderChat(name) {
    import('./chatSystem.js')
        .then(module => {
            const { loadHistory, appendMessage } = module;

            if (!appendMessage || typeof appendMessage !== 'function') {
                console.error("appendMessage không được export từ chatSystem.js");
                return;
            }

            const history = loadHistory(name) || [];
            const chatBox = document.getElementById("chatBox");
            if (!chatBox) return;

            chatBox.innerHTML = ""; // Xóa chat cũ

            history.forEach(m => {
                if (m && m.role && m.content) {
                    appendMessage(m.role, m.content);
                }
            });

            // Scroll xuống dưới cùng
            chatBox.scrollTop = chatBox.scrollHeight;
        })
        .catch(err => {
            console.error("Lỗi khi load chat history:", err);
            const chatBox = document.getElementById("chatBox");
            if (chatBox) {
                chatBox.innerHTML = "<p style='color: #ff6b6b;'>Không tải được lịch sử chat. Hãy thử lại.</p>";
            }
        });
}

// Thêm vào cuối characterManager.js

export function setupSearch() {
    const searchBtn = document.getElementById("searchBtn");
    const searchInput = document.getElementById("searchInput");
    const resultsList = document.getElementById("results");

    if (!searchBtn || !searchInput || !resultsList) {
        console.warn("Không tìm thấy các element search");
        return;
    }

    searchBtn.addEventListener("click", async () => {
        const base = searchInput.value.trim();
        if (!base) return;

        const query = base + " female idol singer actress";
        const results = await searchWikipedia(query);

        resultsList.innerHTML = "";

        results.slice(0, 5).forEach(result => {
            const li = document.createElement("li");
            li.textContent = result.title;
            li.style.cursor = "pointer";

            li.addEventListener("click", async () => {
                const profile = await getProfile(result.title);
                if (profile) {
                    saveCharacter(profile);
                } else {
                    alert("Không lấy được thông tin nhân vật");
                }
            });

            resultsList.appendChild(li);
        });
    });
}