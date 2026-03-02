import { buildCharacterPrompt } from './services/promptBuilder.js';
import { chatWithGemini } from './services/geminiService.js';
import { savedCharacters } from './characterManager.js';
import { advanceTime } from './timeSystem.js';
import { renderCharacterInfo } from './uiHelpers.js';
import { renderSaved } from './characterManager.js';

let isTyping = false;
let conversationHistory = [];

export function setupChat() {
    const sendBtn = document.getElementById("sendBtn");
    const input = document.getElementById("userMessage");

    if (!sendBtn || !input) return;

    sendBtn.addEventListener("click", handleSend);
    input.addEventListener("keydown", e => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    });
}

async function handleSend() {
    if (isTyping) return;

    const selected = JSON.parse(localStorage.getItem("selectedCharacter"));
    if (!selected) return alert("Chưa chọn idol để chat");

    const profile = savedCharacters.find(c => c.name === selected.name);
    if (!profile) return alert("Không tìm thấy idol");

    if (profile.contract?.status !== "active") {
        return alert("Idol này không còn trong công ty nữa.");
    }
	
	if (profile.career.stress >= 80) {  // Ngưỡng thấp hơn project để cảnh báo sớm
        alert(`⚠️ ${profile.name} đang stress cao (${profile.career.stress}/100)! Không thể chat lúc này. Hãy cho ${profile.name} nghỉ ngơi nhé!`);
        return;
    }
	
    const message = document.getElementById("userMessage").value.trim();
    if (!message) return;

    const sendBtn = document.getElementById("sendBtn");
    sendBtn.disabled = true;
    isTyping = true;

    appendMessage("user", message);
    document.getElementById("userMessage").value = "";

    conversationHistory.push({ role: "user", content: message });

    const recent = conversationHistory.slice(-12);
    const historyText = recent.map(m => `${m.role === "user" ? "Bạn" : profile.name}: ${m.content}`).join("\n");

    const prompt = buildCharacterPrompt(profile, historyText);

    showTypingIndicator();

    try {
        const raw = await chatWithGemini(prompt);
        let replyText = raw;
        let timeImpact = 0;

        try {
            const json = JSON.parse(raw);
            replyText = json.reply || raw;
            timeImpact = json.timeImpact || 0;
        } catch {}

        advanceTime(1 + timeImpact);

        removeTypingIndicator();
        await typeWriterEffect(replyText);

        conversationHistory.push({ role: "ai", content: replyText });
        saveHistory(profile.name, conversationHistory);

        // Mỗi lần chat tốn 1 ngày hợp đồng (tùy chọn)
        if (profile.contract) {
            profile.contract.daysRemaining = Math.max(0, profile.contract.daysRemaining - 1);
        }

        localStorage.setItem("celebProfiles", JSON.stringify(savedCharacters));
        localStorage.setItem("selectedCharacter", JSON.stringify(profile));

        renderCharacterInfo(profile);
        renderSaved();

    } catch (err) {
        appendMessage("ai", "⚠️ Lỗi kết nối với Gemini API");
        console.error(err);
    } finally {
        isTyping = false;
        sendBtn.disabled = false;
        removeTypingIndicator();
    }
}

export function appendMessage(role, text) {
    const chatBox = document.getElementById("chatBox");
    const div = document.createElement("div");
    div.className = role === "user" ? "chat-bubble-user" : "chat-bubble-ai";

    const nameSpan = document.createElement("strong");
    nameSpan.textContent = (role === "user" ? "Bạn: " : `${JSON.parse(localStorage.getItem("selectedCharacter"))?.name || "Idol"}: `);
    div.appendChild(nameSpan);

    const textSpan = document.createElement("span");
    textSpan.textContent = text;
    div.appendChild(textSpan);

    chatBox.appendChild(div);
    chatBox.scrollTop = chatBox.scrollHeight;
}

function showTypingIndicator() {
    const chatBox = document.getElementById("chatBox");
    const div = document.createElement("div");
    div.className = "typing-bubble";
    div.id = "typingIndicator";
    div.innerHTML = `<div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div>`;
    chatBox.appendChild(div);
    chatBox.scrollTop = chatBox.scrollHeight;
}

function removeTypingIndicator() {
    document.getElementById("typingIndicator")?.remove();
}

function typeWriterEffect(text) {
    return new Promise(resolve => {
        const chatBox = document.getElementById("chatBox");
        const div = document.createElement("div");
        div.className = "chat-bubble-ai";
        chatBox.appendChild(div);

        let i = 0;
        const speed = 18;

        function type() {
            if (i < text.length) {
                div.textContent += text.charAt(i);
                i++;
                chatBox.scrollTop = chatBox.scrollHeight;
                setTimeout(type, speed);
            } else {
                resolve();
            }
        }
        type();
    });
}

export function loadHistory(name) {
    const key = `chatHistory_${name}`;
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : [];
}

export function saveHistory(name, history) {
    const key = `chatHistory_${name}`;
    const limited = history.slice(-30);  // Giữ 30 tin gần nhất
    localStorage.setItem(key, JSON.stringify(limited));
}