function getApiKey() {
    return localStorage.getItem("geminiApiKey");
}

export async function chatWithGemini(prompt) {
    const API_KEY = getApiKey();
    if (!API_KEY) {
        alert("Chưa nhập Gemini API Key");
        return;
    }

    const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${API_KEY}`,
        {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                contents: [
                    { parts: [{ text: prompt }] }
                ]
            })
        }
    );

    const data = await res.json();

    if (data.error) {
        console.log(data.error);
        return "API Error: " + data.error.message;
    }

    return data.candidates?.[0]?.content?.parts?.[0]?.text || "No response";
}