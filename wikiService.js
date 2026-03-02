// wikiService.js

export async function searchWikipedia(query) {
    // Thêm param để search tốt hơn: tăng limit, lấy snippet rõ hơn, chỉ main namespace
    const baseUrl = 'https://en.wikipedia.org/w/api.php';
    const params = new URLSearchParams({
        action: 'query',
        list: 'search',
        srsearch: query,
        format: 'json',
        origin: '*',
        srlimit: '10',          // tăng từ mặc định 10 lên 10 (có thể 20-50)
        srprop: 'snippet|size|wordcount|timestamp', // thêm info hữu ích
        srwhat: 'text',         // search full text
        srnamespace: '0'        // chỉ main articles (không project/talk)
    });

    const url = `${baseUrl}?${params.toString()}`;

    const res = await fetch(url);
    const data = await res.json();

    return data.query?.search || [];
}

// Hàm mới: thử nhiều cách search nếu kết quả rỗng
export async function smartSearchWikipedia(name) {
    const variations = [
        name.trim(),                             // "Riley Reid"
        `${name} pornographic actress`,          // chuẩn Wikipedia disambig
        `${name} (pornographic actress)`,        // kiểu cũ
        `${name} adult film`, 
        name.replace(/\s+/g, '_'),               // "Riley_Reid" kiểu title
    ];

    for (const q of variations) {
        const results = await searchWikipedia(q);
        if (results.length > 0) {
            return results; // trả về ngay nếu có kết quả
        }
    }

    return []; // không tìm thấy sau tất cả thử
}

// Giữ nguyên getProfile, nhưng có thể cải thiện error handling nhẹ
export async function getProfile(title) {
    const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`;
    
    try {
        const res = await fetch(url);
        if (!res.ok) {
            throw new Error(`HTTP ${res.status}`);
        }
        const data = await res.json();

        return {
            name: data.title,
            summary: data.extract || 'Không có tóm tắt',
            image: data.thumbnail?.source || null,
            url: data.content_urls?.desktop?.page || null
        };
    } catch (err) {
        console.error('getProfile error:', err);
        return null; // hoặc throw nếu muốn
    }
}