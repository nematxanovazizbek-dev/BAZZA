/**
 * BAZZAR - Supabase Client Konfiguratsiyasi
 * Eslatma: Frontendda FAQAT ochiq (publishable / anon) kalit ishlatiladi.
 * Barcha ma'lumotlar xavfsizligi Supabase Row Level Security (RLS) orqali himoyalangan.
 */

(function () {
    const SUPABASE_URL = 'https://yghbbfndgdgunsmwdgvh.supabase.co';
    const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_wBmGXg-tzyPQlodUk8clKw_03ZZabrO';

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

    window.BazzarSupabase = {
        url: SUPABASE_URL,
        getClient,
        isReady() {
            return Boolean(getClient());
        }
    };
})();
