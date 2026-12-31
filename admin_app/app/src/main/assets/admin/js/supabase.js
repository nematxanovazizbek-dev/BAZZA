/**
 * BAZZAR - Supabase Client Konfiguratsiyasi, Xatoliklar va Storage Yordamchisi
 * Eslatma: Frontendda FAQAT ochiq (publishable / anon) kalit ishlatiladi.
 * Barcha ma'lumotlar xavfsizligi Supabase Row Level Security (RLS) orqali himoyalangan.
 */

(function () {
    const SUPABASE_URL = 'https://yghbbfndgdgunsmwdgvh.supabase.co';
    const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_wBmGXg-tzyPQlodUk8clKw_03ZZabrO';
    const MEDIA_BUCKET = 'bazzar-media';

    let client = null;

    function getClient() {
        if (client) return client;
        if (typeof window !== 'undefined' && window.supabase && typeof window.supabase.createClient === 'function') {
            client = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
                auth: {
                    persistSession: true,
                    autoRefreshToken: true,
                    detectSessionInUrl: true,
                    storageKey: 'bazzar_supabase_auth'
                }
            });
        }
        return client;
    }

    function isOnline() {
        return typeof navigator === 'undefined' ? true : navigator.onLine !== false;
    }

    function formatError(err, fallback = "Bulut bilan aloqada xatolik yuz berdi.") {
        if (!isOnline()) {
            return "Internet aloqasi yo'q! Ma'lumot bulutga saqlanmadi. Internetni yoqib qayta urinib ko'ring.";
        }
        if (!err) return fallback;
        const msg = String(err.message || err.error_description || err.details || err || '').trim();
        const lower = msg.toLowerCase();

        if (lower.includes('failed to fetch') || lower.includes('networkerror') || lower.includes('network request failed') || lower.includes('load failed')) {
            return "Internet aloqasi uzilgan yoki serverga ulanib bo'lmadi. Qayta urinib ko'ring.";
        }
        if (lower.includes('row-level security') || lower.includes('permission denied') || lower.includes('42501')) {
            return "Ruxsat yetarli emas! Akkaunt huquqlarini tekshiring yoki qayta kiring.";
        }
        if (lower.includes('jwt expired') || lower.includes('invalid jwt') || lower.includes('tizimga kirilmagan')) {
            return "Sessiya muddati tugagan. Iltimos, tizimga qayta kiring.";
        }
        if (lower.includes('yetarli qoldiq')) {
            return msg;
        }
        if (lower.includes('duplicate key')) {
            return "Bu yozuv bazada allaqachon mavjud.";
        }
        return msg || fallback;
    }

    function notifyError(actionLabel, err) {
        const detail = formatError(err);
        const text = actionLabel ? `${actionLabel}: ${detail}` : detail;
        console.error('[BazzarSupabase]', text, err);
        if (typeof window !== 'undefined' && window.Utils && typeof window.Utils.showToast === 'function') {
            window.Utils.showToast(text, 'error', 5000);
        }
        return text;
    }

    function dataUrlToBlob(dataUrl) {
        const parts = String(dataUrl).split(',');
        const mimeMatch = parts[0].match(/:(.*?);/);
        const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
        const binary = atob(parts[1] || '');
        const len = binary.length;
        const arr = new Uint8Array(len);
        for (let i = 0; i < len; i++) arr[i] = binary.charCodeAt(i);
        return new Blob([arr], { type: mime });
    }

    function mimeToExt(mime, fallbackName = '') {
        const m = String(mime || '').toLowerCase();
        if (m.includes('png')) return 'png';
        if (m.includes('webp')) return 'webp';
        if (m.includes('svg')) return 'svg';
        if (m.includes('jpeg') || m.includes('jpg')) return 'jpg';
        const dot = String(fallbackName || '').split('.').pop().toLowerCase();
        if (['jpg', 'jpeg', 'png', 'webp', 'svg'].includes(dot)) return dot === 'jpeg' ? 'jpg' : dot;
        return 'jpg';
    }

    async function uploadImage(fileOrDataUrl, folder = 'products', preferredName = '') {
        if (!isOnline()) {
            throw new Error("Internet aloqasi yo'q! Rasmni yuklash uchun internet kerak.");
        }
        const sb = getClient();
        if (!sb) {
            throw new Error("Supabase ulanishi tayyor emas.");
        }
        const storeId = (typeof window !== 'undefined' && window.Auth && typeof window.Auth.getStoreId === 'function')
            ? window.Auth.getStoreId()
            : null;
        if (!storeId) {
            throw new Error("Rasm yuklash uchun avval tizimga kiring.");
        }

        let blob;
        if (typeof fileOrDataUrl === 'string' && fileOrDataUrl.startsWith('data:image/')) {
            blob = dataUrlToBlob(fileOrDataUrl);
        } else if (fileOrDataUrl instanceof Blob) {
            blob = fileOrDataUrl;
        } else {
            throw new Error("Noto'g'ri rasm formati.");
        }

        const ext = mimeToExt(blob.type, preferredName);
        const safeFolder = String(folder || 'products').replace(/[^a-z0-9_-]/gi, '') || 'products';
        const filePath = `${storeId}/${safeFolder}/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;

        const { error: uploadError } = await sb.storage
            .from(MEDIA_BUCKET)
            .upload(filePath, blob, {
                contentType: blob.type || 'image/jpeg',
                cacheControl: '31536000',
                upsert: true
            });

        if (uploadError) {
            throw new Error(formatError(uploadError, "Rasmni Supabase Storage'ga yuklab bo'lmadi."));
        }

        const { data: pubData } = sb.storage.from(MEDIA_BUCKET).getPublicUrl(filePath);
        if (!pubData || !pubData.publicUrl) {
            throw new Error("Rasm havolasini olishda xatolik yuz berdi.");
        }
        return pubData.publicUrl;
    }

    window.BazzarSupabase = {
        url: SUPABASE_URL,
        mediaBucket: MEDIA_BUCKET,
        getClient,
        isReady() {
            return Boolean(getClient());
        },
        isOnline,
        formatError,
        notifyError,
        uploadImage
    };
})();
