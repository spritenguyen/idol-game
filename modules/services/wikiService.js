// modules/services/wikiService.js

export async function searchWikipedia(query) {
    const baseUrl = 'https://en.wikipedia.org/w/api.php';
    const params = new URLSearchParams({
        action: 'query',
        list: 'search',
        srsearch: query,
        format: 'json',
        origin: '*',
        srlimit: '10',
        srprop: 'snippet|size|wordcount|timestamp',
        srwhat: 'text',
        srnamespace: '0'
    });

    const url = `${baseUrl}?${params.toString()}`;

    try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
        
        const data = await res.json();
        return data.query?.search || [];
    } catch (err) {
        console.error('searchWikipedia error:', err);
        return [];
    }
}

// Hàm tìm kiếm thông minh hơn (thử nhiều biến thể nếu cần)
export async function smartSearchWikipedia(name) {
    const variations = [
        name.trim(),
        `${name} female idol`,
        `${name} singer`,
        `${name} actress`,
        `${name} (singer)`,
        `${name} (actress)`
    ];

    for (const q of variations) {
        const results = await searchWikipedia(q);
        if (results.length > 0) {
            return results;
        }
    }
    return [];
}

// Lấy thông tin chi tiết trang Wikipedia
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
        return null;
    }
}