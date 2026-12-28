/**
 * BAZZAR - Ko'p tilli lug'at (i18n)
 * Barcha autentifikatsiya, rollar, xatoliklar va migratsiya matnlari shu faylda saqlanadi.
 * Kelajakda 'ru' yoki 'en' tillarini qo'shish uchun DICTIONARIES ga yangi kalit qo'shish kifoya.
 */

(function () {
    const DICTIONARIES = {
        uz: {
            app: {
                brand: "BAZZAR",
                subtitle: "Savdo, ombor va moliya boshqaruvi",
                loading: "Yuklanmoqda...",
                logout: "Chiqish",
                logoutConfirmTitle: "Tizimdan chiqish",
                logoutConfirmMsg: "Haqiqatan ham akkauntingizdan chiqmoqchimisiz?",
                logoutConfirmBtn: "Ha, chiqish",
                loggedOut: "Tizimdan muvaffaqiyatli chiqdingiz",
                accessDenied: "Sizda ushbu bo'limga kirish huquqi yo'q",
                ownerBadge: "Egasi",
                staffBadge: "Xodim"
            },
            auth: {
                loginTitle: "Tizimga kirish",
                loginDesc: "Do'koningiz ma'lumotlariga kirish uchun email va parolingizni kiriting.",
                registerTitle: "Yangi do'kon ochish",
                registerDesc: "Bir daqiqada BAZZAR akkauntini yarating — sayt va mobil ilovada bir xil ma'lumot bilan ishlang.",
                forgotTitle: "Parolni tiklash",
                forgotDesc: "Ro'yxatdan o'tgan email manzilingizni kiriting — parolni yangilash havolasini yuboramiz.",
                resetTitle: "Yangi parol o'rnatish",
                resetDesc: "Akkauntingiz uchun kamida 8 belgidan iborat yangi parol kiriting.",
                storeCreatedTitle: "Do'koningiz ochildi!",
                storeCreatedDesc: "Tabriklaymiz! Do'koningiz muvaffaqiyatli yaratildi va barcha ma'lumotlar endi serverda xavfsiz saqlanadi.",
                emailConfirmTitle: "Email manzilingizni tasdiqlang",
                emailConfirmDesc: "Tasdiqlash havolasi {email} manziliga yuborildi. Xatdagi havolani bosib, so'ng tizimga kiring.",
                continueToApp: "Asosiy menyuga o'tish",
                backToLogin: "Kirish sahifasiga qaytish",

                // Tabs / links
                tabLogin: "Kirish",
                tabRegister: "Ro'yxatdan o'tish",
                forgotLink: "Parolni unutdim?",
                noAccountPrompt: "Hali do'koningiz yo'qmi?",
                haveAccountPrompt: "Allaqachon akkauntingiz bormi?",

                // Form labels
                storeNameLabel: "Do'kon nomi",
                storeNamePlaceholder: "Masalan: BAZZAR Dekor",
                fullNameLabel: "Ismingiz",
                fullNamePlaceholder: "Masalan: Azizbek",
                phoneLabel: "Telefon raqami",
                phonePlaceholder: "+998 90 123 45 67",
                emailLabel: "Email manzili",
                emailPlaceholder: "misol@gmail.com",
                passwordLabel: "Parol",
                passwordPlaceholder: "Kamida 8 ta belgi",
                passwordConfirmLabel: "Parolni takrorlang",
                passwordConfirmPlaceholder: "Parolni qayta kiriting",
                newPasswordLabel: "Yangi parol",
                newPasswordConfirmLabel: "Yangi parolni takrorlang",

                // Buttons
                btnLogin: "Tizimga kirish",
                btnRegister: "Do'konni ochish",
                btnSendReset: "Tiklash havolasini yuborish",
                btnSavePassword: "Yangi parolni saqlash",
                btnSubmitting: "Tekshirilmoqda...",

                // Validation & feedback
                errStoreRequired: "Do'kon nomini kiriting.",
                errNameRequired: "Ismingizni kiriting.",
                errPhoneInvalid: "Telefon raqamini to'liq kiriting (kamida 9 ta raqam).",
                errEmailInvalid: "To'g'ri email manzilini kiriting.",
                errPasswordShort: "Parol kamida 8 ta belgidan iborat bo'lishi kerak.",
                errPasswordMismatch: "Parollar bir-biriga mos kelmadi.",
                errEmailExists: "Bu email manzili bilan allaqachon ro'yxatdan o'tilgan. Kirish bo'limidan foydalaning.",
                errPhoneExists: "Bu telefon raqami boshqa akkauntda ro'yxatdan o'tgan.",
                errInvalidCredentials: "Email yoki parol noto'g'ri. Qayta tekshirib ko'ring.",
                errEmailNotConfirmed: "Email manzilingiz hali tasdiqlanmagan. Pochtangizdagi tasdiqlash havolasini bosing.",
                errTooManyRequests: "Juda ko'p urinish bo'ldi. Biroz kutib, qayta urinib ko'ring.",
                errNetwork: "Server bilan aloqa uzildi. Internetni tekshirib qayta urinib ko'ring.",
                errNoStore: "Sizning akkauntingizga hali birorta do'kon biriktirilmagan. Do'kon egasidan taklif so'rang yoki yangi do'kon oching.",
                errGeneric: "Xatolik yuz berdi. Iltimos, qayta urinib ko'ring.",

                msgResetSent: "Parolni tiklash havolasi {email} manziliga yuborildi. Pochtangizni tekshiring.",
                msgPasswordUpdated: "Parolingiz muvaffaqiyatli yangilandi!",
                msgWelcomeBack: "Xush kelibsiz, {name}!"
            },
            staff: {
                sectionTitle: "Xodimlar va Huquqlar",
                sectionDesc: "Do'koningizga kassir yoki omborchi taklif qiling va ularning ruxsatlarini boshqaring.",
                inviteTitle: "Yangi xodim taklif qilish",
                inviteEmailLabel: "Xodim email manzili",
                inviteEmailPlaceholder: "xodim@gmail.com",
                inviteNameLabel: "Xodim ismi",
                inviteNamePlaceholder: "Masalan: Sardor (Kassir)",
                inviteBtn: "Taklif yaratish",
                inviteCreated: "Taklif saqlandi! Xodim {email} orqali ro'yxatdan o'tsa yoki kirsa, avtomatik do'koningizga ulanadi.",
                inviteRevoked: "Taklif bekor qilindi.",
                memberUpdated: "Xodim huquqlari yangilandi.",
                memberRemoved: "Xodim do'kondan o'chirildi.",
                membersListTitle: "Faol a'zolar",
                pendingInvitesTitle: "Kutilayotgan takliflar",
                noPendingInvites: "Hozircha kutilayotgan takliflar yo'q.",
                ownerOnlyHint: "Xodimlar va huquqlarni faqat do'kon egasi boshqarishi mumkin.",
                perms: {
                    sales: "Sotuv va Savdolar",
                    inventory: "Tovarlar ombori",
                    debts: "Qarzlar",
                    returns: "Qaytish (Vozvrat)",
                    customers: "Mijozlar",
                    suppliers: "Ta'minot",
                    expenses: "Kassa / Xarajatlar",
                    reports: "Tahlil va hisobotlar",
                    settings: "Sozlamalar"
                }
            },
            migration: {
                title: "Eski ma'lumotlarni serverga ko'chirish",
                desc: "Brauzeringizda avval saqlangan mahsulot, savdo, mijoz va qarz ma'lumotlari topildi. Ularni xavfsiz tarzda serverdagi do'koningizga ko'chirishingiz mumkin.",
                backupBtn: "Avval zaxira (JSON) yuklab olish",
                startBtn: "Serverga ko'chirish",
                skipBtn: "Keyinroq",
                doneTitle: "Ko'chirish yakunlandi!"
            }
        }
    };

    const I18n = {
        lang: localStorage.getItem('bazzar_lang') || 'uz',

        setLang(lang) {
            if (DICTIONARIES[lang]) {
                this.lang = lang;
                try { localStorage.setItem('bazzar_lang', lang); } catch (e) {}
            }
        },

        t(key, params = {}) {
            const dict = DICTIONARIES[this.lang] || DICTIONARIES.uz;
            const parts = String(key || '').split('.');
            let val = dict;
            for (const p of parts) {
                if (val && typeof val === 'object' && p in val) {
                    val = val[p];
                } else {
                    val = null;
                    break;
                }
            }
            if (typeof val !== 'string') return key;
            return val.replace(/\{(\w+)\}/g, (_, k) => (params[k] !== undefined ? String(params[k]) : ''));
        },

        mapAuthError(err) {
            const msg = String((err && (err.message || err.error_description || err)) || '').toLowerCase();
            if (!msg) return this.t('auth.errGeneric');
            if (msg.includes('invalid login credentials') || msg.includes('invalid_credentials')) {
                return this.t('auth.errInvalidCredentials');
            }
            if (msg.includes('email not confirmed')) {
                return this.t('auth.errEmailNotConfirmed');
            }
            if (msg.includes('already registered') || msg.includes('user already exists') || msg.includes('profiles_email_lower_unique')) {
                return this.t('auth.errEmailExists');
            }
            if (msg.includes('profiles_phone_normalized_unique') || msg.includes('phone_exists')) {
                return this.t('auth.errPhoneExists');
            }
            if (msg.includes('password') && (msg.includes('6') || msg.includes('8') || msg.includes('short') || msg.includes('weak'))) {
                return this.t('auth.errPasswordShort');
            }
            if (msg.includes('rate limit') || msg.includes('too many') || msg.includes('429')) {
                return this.t('auth.errTooManyRequests');
            }
            if (msg.includes('failed to fetch') || msg.includes('network') || msg.includes('load failed')) {
                return this.t('auth.errNetwork');
            }
            return this.t('auth.errGeneric');
        }
    };

    window.I18n = I18n;
})();
