import { startProject, restIdol } from './projectSystem.js';
import { releaseIdol } from './characterManager.js';

export function renderCharacterInfo(char) {
    const container = document.getElementById("characterInfo");
    if (!container || !char) {
        container.innerHTML = "<p>Chọn một idol để xem thông tin</p>";
        return;
    }

    let traitsText = "";
    if (char.traits && char.traits.length > 0) {
        traitsText = `<p><strong>Traits:</strong> ${char.traits.join(", ")}</p>`;
    }
    if (char.rareTrait) {
        traitsText += `<p><strong>Rare Trait:</strong> ${char.rareTrait}</p>`;
    }

    let contractInfo = "";
    if (char.contract) {
        contractInfo = `
            <p><strong>Hợp đồng:</strong> ${char.contract.status === "active" ? "Đang hoạt động" : "Hết hạn / Đã nghỉ"}
            ${char.contract.daysRemaining !== undefined ? ` - Còn ${char.contract.daysRemaining} ngày` : ""}
            </p>
            <p><strong>Loyalty:</strong> ${char.contract.loyalty || "?"} / 100</p>
        `;
    }

    container.innerHTML = `
        ${char.image ? `<img src="${char.image}" alt="${char.name}" style="max-width:180px; border-radius:12px;">` : ""}
        <h2>${char.name}</h2>
        <p>${char.summary || "Không có thông tin chi tiết"}</p>
        ${traitsText}
        <p><strong>Fame:</strong> ${char.career?.fame || 0}</p>
        <p><strong>Stress:</strong> ${char.career?.stress || 0}/100 
            ${char.career?.stress >= 80 ? ' 🔥' : ''}
        </p>
        ${contractInfo}        
		`;
		const actionDiv = document.createElement("div");
		actionDiv.style.marginTop = "20px";
		actionDiv.style.display = "flex";
		actionDiv.style.flexWrap = "wrap";
		actionDiv.style.gap = "10px";

		const actions = [
		{ text: "📸 Chụp ảnh", type: "photo" },
		{ text: "📺 Talkshow", type: "tv" },
		{ text: "🎤 Mini concert", type: "tour" },
		{ text: "😴 Nghỉ ngơi", fn: () => restIdol(char.name) },
		{ text: "🗑️ Sa thải", fn: () => releaseIdol(char.name), style: "background:#e11d48;" }
		];

	actions.forEach(action => {
    const btn = document.createElement("button");
    btn.textContent = action.text;

    if (action.type) {
        // Project buttons
        btn.addEventListener("click", () => {
            startProject(char.name, action.type);
        });
    } else if (action.fn) {
        // Rest & Release
        btn.addEventListener("click", action.fn);
    }

    if (action.style) {
        btn.style.background = "#e11d48";
    }

    actionDiv.appendChild(btn);
	});

	container.appendChild(actionDiv);
    
}

export function setupApiKey() {
    const btn = document.getElementById("saveKeyBtn");
    const input = document.getElementById("apiKeyInput");

    if (!btn || !input) return;

    input.value = localStorage.getItem("geminiApiKey") || "";

    btn.addEventListener("click", () => {
        const key = input.value.trim();
        if (key) {
            localStorage.setItem("geminiApiKey", key);
            alert("Đã lưu Gemini API Key!");
        } else {
            alert("Vui lòng nhập key hợp lệ");
        }
    });
}