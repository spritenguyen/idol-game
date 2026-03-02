// main.js - Entry point chính, giữ ngắn gọn nhất có thể

import { initGameState } from './modules/gameState.js';
import { renderSaved, setupSearch } from './modules/characterManager.js';
import { setupChat } from './modules/chatSystem.js';
import { setupApiKey } from './modules/uiHelpers.js';

// Khởi động toàn bộ game khi DOM đã sẵn sàng
document.addEventListener('DOMContentLoaded', () => {
    console.log("IDOL INTERACTION GAME - Khởi động...");

    // 1. Khởi tạo trạng thái game (money, day, rival, agency...)
    initGameState();

    // 2. Render danh sách idol đã lưu ngay từ đầu
    renderSaved();

    // 3. Gắn sự kiện tìm kiếm idol từ Wikipedia
    setupSearch();

    // 4. Gắn sự kiện chat (send message, enter key...)
    setupChat();

    // 5. Xử lý lưu API Key Gemini
    setupApiKey();

    console.log("Game đã sẵn sàng chơi!");
});