/**
 * Vercel Serverless Function: /api/usd-rate
 * Fetches the latest #валютакурси post from https://t.me/s/Namangan_Dollar_rasmiy
 * and returns parsed USD buy/sell rates in UZS.
 */

const CHANNEL_URL = 'https://t.me/s/Namangan_Dollar_rasmiy';

function decodeHtmlEntities(str) {
    return String(str || '')
        .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(parseInt(dec, 10)))
        .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&apos;/g, "'")
        .replace(/&nbsp;/g, ' ');
}

function cleanNumber(raw) {
    if (!raw) return 0;
    const digits = String(raw).replace(/[^0-9]/g, '');
    const num = parseInt(digits, 10);
    return Number.isFinite(num) ? num : 0;
}

function parseCurrencyPost(rawInput, postDateIso) {
    let text = decodeHtmlEntities(
        String(rawInput || '')
            .replace(/<br\s*\/?>/gi, '\n')
            .replace(/<[^>]+>/g, '')
    );
    // Unwrap Markdown links [label](url) -> label and strip emphasis/code markers
    text = text
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .replace(/[*_~`]/g, '');

    const isCurrencyPost = /#валютакурси/i.test(text) ||
        /АҚШ\s*Доллари/i.test(text) ||
        (/Олиниши/i.test(text) && /Сотилиши/i.test(text));

    if (!isCurrencyPost) return null;

    // Narrow to USD section if present so other currencies later in a post don't collide
    const usdIdx = text.search(/АҚШ\s*Доллари/i);
    const usdSection = usdIdx >= 0 ? text.slice(usdIdx) : text;

    // 1. Try extracting direct 1$ lines: e.g. "⤵️💰 12'090" and "⤴️💰 12'130"
    let buyRate = 0;
    let sellRate = 0;

    const buyEmojiMatch = usdSection.match(/⤵️[^\n\d]{0,25}(\d{2}[\s'’.,]?\d{3})/);
    const sellEmojiMatch = usdSection.match(/⤴️[^\n\d]{0,25}(\d{2}[\s'’.,]?\d{3})/);

    if (buyEmojiMatch) buyRate = cleanNumber(buyEmojiMatch[1]);
    if (sellEmojiMatch) sellRate = cleanNumber(sellEmojiMatch[1]);

    // 2. Fallback: "Олиниши 100$ = 1'209'000" / "Сотилиши 100$ = 1'213'000"
    if (!buyRate) {
        const m = usdSection.match(/Олиниши[^\n]*?100\s*\$\s*=\s*([\d\s'’.,]+)/i);
        if (m) {
            const per100 = cleanNumber(m[1]);
            if (per100 >= 500000) buyRate = Math.round(per100 / 100);
        }
    }
    if (!sellRate) {
        const m = usdSection.match(/Сотилиши[^\n]*?100\s*\$\s*=\s*([\d\s'’.,]+)/i);
        if (m) {
            const per100 = cleanNumber(m[1]);
            if (per100 >= 500000) sellRate = Math.round(per100 / 100);
        }
    }

    // Sanity check (5 000 .. 50 000 so'm)
    if (buyRate < 5000 || buyRate > 50000) buyRate = 0;
    if (sellRate < 5000 || sellRate > 50000) sellRate = 0;

    if (!buyRate && !sellRate) return null;
    if (!sellRate) sellRate = buyRate;
    if (!buyRate) buyRate = sellRate;

    const timeMatch = text.match(/(\d{1,2}:\d{2}\s*,\s*\d{2}\/\d{2}\/\d{4})/);

    return {
        buyRate,
        sellRate,
        postTime: timeMatch ? timeMatch[1] : '',
        postDateIso: postDateIso || '',
        rawSnippet: text.split('\n').slice(0, 12).join('\n').trim()
    };
}

function extractLatestRateFromTelegramHtml(payload) {
    const raw = String(payload || '');
    if (!raw) return null;

    // 1. Raw Telegram web preview HTML
    if (raw.includes('class="tgme_widget_message_wrap')) {
        const blocks = raw.split(/class="tgme_widget_message_wrap/i);
        for (let i = blocks.length - 1; i >= 1; i--) {
            const block = blocks[i];
            const textMatch = block.match(/<div class="tgme_widget_message_text[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
            if (!textMatch) continue;
            const dateMatch = block.match(/<time[^>]*datetime="([^"]+)"/i);
            const parsed = parseCurrencyPost(textMatch[1], dateMatch ? dateMatch[1] : '');
            if (parsed) return parsed;
        }
        return null;
    }

    // 2. Markdown / plain text fallback (e.g. r.jina.ai)
    let chunks = raw.split(/(?=\[#валютакурси|#валютакурси)/i);
    if (chunks.length <= 1) {
        chunks = raw.split(/(?=АҚШ\s*Доллари)/i);
    }
    for (let i = chunks.length - 1; i >= 0; i--) {
        const parsed = parseCurrencyPost(chunks[i].slice(0, 1800), '');
        if (parsed) return parsed;
    }
    return null;
}

module.exports = async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');

    if (req.method === 'OPTIONS') {
        res.statusCode = 200;
        res.end();
        return;
    }

    try {
        const response = await fetch(CHANNEL_URL, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                'Accept-Language': 'uz,ru;q=0.9,en;q=0.8'
            }
        });

        if (!response.ok) {
            throw new Error(`Telegram returned HTTP ${response.status}`);
        }

        const html = await response.text();
        const parsed = extractLatestRateFromTelegramHtml(html);

        if (!parsed) {
            res.statusCode = 404;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify({ ok: false, error: 'Valyuta kursi posti topilmadi' }));
            return;
        }

        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({
            ok: true,
            source: 'https://t.me/Namangan_Dollar_rasmiy',
            ...parsed,
            fetchedAt: new Date().toISOString()
        }));
    } catch (err) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({
            ok: false,
            error: err.message || 'Server xatoligi'
        }));
    }
};

module.exports.extractLatestRateFromTelegramHtml = extractLatestRateFromTelegramHtml;
module.exports.parseCurrencyPost = parseCurrencyPost;
