/**
 * BAZZAR - Akkaunt, Kirish, Ro'yxatdan o'tish, Rollar va Huquqlar Moduli
 * Supabase Auth + PostgreSQL RLS asosida ishlaydi.
 */

(function () {
    const PERM_KEYS = ['sales', 'inventory', 'debts', 'returns', 'customers', 'suppliers', 'expenses', 'reports', 'settings'];

    const VIEW_TO_PERM = {
        dashboard: null,
        pos: 'sales',
        sales: 'sales',
        products: 'inventory',
        debts: 'debts',
        returns: 'returns',
        customers: 'customers',
        suppliers: 'suppliers',
        expenses: 'expenses',
        reports: 'reports',
        settings: null, // Sozlamalarda profil/chiqish barchaga, do'kon rekvizitlari 'settings' huquqiga
        profile: null
    };

    const Auth = {
        session: null,
        user: null,
        profile: null,
        store: null,
        membership: null,
        mode: 'login', // 'login' | 'register' | 'forgot' | 'reset' | 'store_created' | 'email_confirm'
        pendingEmail: '',
        createdStoreName: '',
        _readyCallbacks: [],
        _initialized: false,

        t(key, params) {
            return window.I18n ? window.I18n.t(key, params) : key;
        },

        getClient() {
            return window.BazzarSupabase ? window.BazzarSupabase.getClient() : null;
        },

        isAuthenticated() {
            return Boolean(this.session && this.user && this.store && this.membership);
        },

        isOwner() {
            return Boolean(this.membership && this.membership.role === 'owner');
        },

        can(perm) {
            if (!perm) return true;
            if (!this.membership) return false;
            if (this.membership.role === 'owner') return true;
            return Boolean(this.membership.permissions && this.membership.permissions[perm]);
        },

        canView(viewName) {
            if (!this.isAuthenticated()) return false;
            const perm = VIEW_TO_PERM[viewName];
            return this.can(perm);
        },

        getStoreId() {
            return this.store ? this.store.id : null;
        },

        onReady(cb) {
            if (this.isAuthenticated()) {
                try { cb(this); } catch (e) {}
            } else {
                this._readyCallbacks.push(cb);
            }
        },

        _notifyReady() {
            const cbs = this._readyCallbacks.splice(0);
            cbs.forEach(cb => {
                try { cb(this); } catch (e) {}
            });
            try {
                window.dispatchEvent(new CustomEvent('bazzar:auth-ready', {
                    detail: { user: this.user, store: this.store, membership: this.membership }
                }));
            } catch (e) {}
        },

        async init() {
            if (this._initialized) return;
            this._initialized = true;

            this._ensureOverlay();

            const sb = this.getClient();
            if (!sb) {
                this._showOverlay('login');
                this._showAlert(this.t('auth.errNetwork'), 'error');
                return;
            }

            sb.auth.onAuthStateChange(async (event, session) => {
                if (event === 'PASSWORD_RECOVERY') {
                    this.session = session;
                    this.user = session ? session.user : null;
                    this._showOverlay('reset');
                    return;
                }
                if (event === 'SIGNED_OUT') {
                    this.session = null;
                    this.user = null;
                    this.profile = null;
                    this.store = null;
                    this.membership = null;
                    this._updateAccountUI();
                    this._showOverlay('login');
                }
            });

            try {
                const { data, error } = await sb.auth.getSession();
                if (error) throw error;

                if (data && data.session && data.session.user) {
                    // Check if URL has recovery hash
                    const hash = String(window.location.hash || '');
                    if (hash.includes('type=recovery')) {
                        this.session = data.session;
                        this.user = data.session.user;
                        this._showOverlay('reset');
                        return;
                    }
                    this.session = data.session;
                    this.user = data.session.user;
                    const loaded = await this.loadUserStoreContext();
                    if (loaded) {
                        this._hideOverlay();
                        this._applyAuthenticatedState();
                        this._notifyReady();
                        return;
                    }
                }
            } catch (err) {
                console.warn('Auth session check error:', err);
            }

            this._showOverlay('login');
        },

        async loadUserStoreContext() {
            const sb = this.getClient();
            if (!sb || !this.user) return false;

            const fetchMembership = async () => {
                const { data, error } = await sb
                    .from('store_members')
                    .select('id, store_id, role, permissions, is_active, stores(*)')
                    .eq('user_id', this.user.id)
                    .eq('is_active', true)
                    .limit(1);
                if (error) throw error;
                return Array.isArray(data) && data.length > 0 ? data[0] : null;
            };

            let member = await fetchMembership();

            // 1. Agar hali do'konga ulanmagan bo'lsa, kutilayotgan xodim takliflarini tekshiramiz
            if (!member) {
                const meta = this.user.user_metadata || {};
                try {
                    await sb.rpc('accept_pending_invites', {
                        p_full_name: meta.full_name || '',
                        p_phone: meta.phone || ''
                    });
                    member = await fetchMembership();
                } catch (e) {
                    console.warn('accept_pending_invites warning:', e);
                }
            }

            // 2. Agar email tasdiqlangandan keyin kirayotgan yangi do'kon egasi bo'lsa
            if (!member) {
                const meta = this.user.user_metadata || {};
                if (meta.store_name && meta.full_name && meta.phone) {
                    try {
                        await sb.rpc('register_store_owner', {
                            p_store_name: meta.store_name,
                            p_full_name: meta.full_name,
                            p_phone: meta.phone
                        });
                        member = await fetchMembership();
                        if (member) {
                            this.createdStoreName = meta.store_name;
                        }
                    } catch (e) {
                        console.warn('register_store_owner auto-complete warning:', e);
                    }
                }
            }

            if (!member || !member.stores) {
                this._showOverlay('login');
                this._showAlert(this.t('auth.errNoStore'), 'error');
                return false;
            }

            this.membership = {
                id: member.id,
                store_id: member.store_id,
                role: member.role,
                permissions: member.permissions || {}
            };
            this.store = member.stores;

            try {
                const { data: prof } = await sb
                    .from('profiles')
                    .select('id, full_name, phone, email')
                    .eq('id', this.user.id)
                    .maybeSingle();
                this.profile = prof || {
                    id: this.user.id,
                    full_name: (this.user.user_metadata && this.user.user_metadata.full_name) || this.user.email,
                    phone: (this.user.user_metadata && this.user.user_metadata.phone) || '',
                    email: this.user.email
                };
            } catch (e) {
                this.profile = { id: this.user.id, full_name: this.user.email, phone: '', email: this.user.email };
            }

            return true;
        },

        _applyAuthenticatedState() {
            this._updateAccountUI();
            this.applyPermissionsToUI();
            if (window.App) {
                try {
                    window.App.applyCompanyInfo();
                    const cur = window.App.currentView || 'dashboard';
                    if (!this.canView(cur)) {
                        window.App.navigateTo('dashboard', false, true);
                    } else if (cur === 'dashboard' && window.DashboardModule) {
                        window.DashboardModule.render();
                    } else if (cur === 'settings' && window.SettingsModule) {
                        window.SettingsModule.render();
                    }
                } catch (e) {}
            }
        },

        _updateAccountUI() {
            const pill = document.getElementById('topbarAccountBtn');
            const label = document.getElementById('topbarAccountLabel');
            const profInit = document.getElementById('topbarProfileInitials');
            let fallbackStore = 'BAZZAR';
            let fallbackSeller = '';
            try {
                if (window.Store && typeof Store.getSettings === 'function') {
                    const s = Store.getSettings() || {};
                    fallbackStore = s.companyName || 'BAZZAR';
                    fallbackSeller = s.sellerName || '';
                }
            } catch (e) {}

            if (profInit && window.Utils && typeof Utils.getInitials === 'function') {
                const who = (this.profile && this.profile.full_name) || fallbackSeller || (this.store && this.store.name) || fallbackStore;
                profInit.textContent = Utils.getInitials(who);
            }
            if (pill && label) {
                pill.style.display = '';
                if (this.isAuthenticated()) {
                    const name = (this.store && this.store.name) || (this.profile && this.profile.full_name) || this.user.email;
                    label.textContent = name;
                } else {
                    label.textContent = fallbackStore;
                }
            }
            if (window.App) {
                if (typeof App.updateNetworkStatus === 'function') App.updateNetworkStatus();
                if (typeof App.renderProfileMenu === 'function' && App._profileMenuOpen) App.renderProfileMenu();
            }
        },

        applyPermissionsToUI() {
            if (!this.isAuthenticated()) return;
            document.querySelectorAll('.bottom-nav-item[data-view]').forEach(btn => {
                const view = btn.getAttribute('data-view');
                btn.style.display = this.canView(view) ? '' : 'none';
            });
            const posBtn = document.querySelector('.topbar-pos-btn');
            if (posBtn) {
                posBtn.style.display = this.can('sales') ? '' : 'none';
            }
            if (window.App && typeof App.updateDockDividers === 'function') {
                App.updateDockDividers();
            }
        },

        // ==========================================
        // AUTH OVERLAY UI (BAZZAR Original Design)
        // ==========================================
        _ensureOverlay() {
            if (document.getElementById('bazzarAuthOverlay')) return;
            const el = document.createElement('div');
            el.id = 'bazzarAuthOverlay';
            el.className = 'bazzar-auth-overlay hidden';
            document.body.appendChild(el);
        },

        _showOverlay(mode = 'login') {
            this.mode = mode;
            this._ensureOverlay();
            const overlay = document.getElementById('bazzarAuthOverlay');
            overlay.classList.remove('hidden');
            this._renderOverlay();
        },

        _hideOverlay() {
            const overlay = document.getElementById('bazzarAuthOverlay');
            if (overlay) overlay.classList.add('hidden');
        },

        _showAlert(message, type = 'error') {
            const box = document.getElementById('bazzarAuthAlert');
            if (!box) return;
            box.textContent = message;
            box.className = `bazzar-auth-alert show ${type}`;
        },

        _clearAlert() {
            const box = document.getElementById('bazzarAuthAlert');
            if (box) {
                box.textContent = '';
                box.className = 'bazzar-auth-alert';
            }
        },

        _setLoading(btnId, isLoading, defaultLabel) {
            const btn = document.getElementById(btnId);
            if (!btn) return;
            btn.disabled = isLoading;
            btn.textContent = isLoading ? this.t('auth.btnSubmitting') : defaultLabel;
        },

        switchMode(mode) {
            this.mode = mode;
            this._renderOverlay();
        },

        _renderOverlay() {
            const overlay = document.getElementById('bazzarAuthOverlay');
            if (!overlay) return;

            const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
            const themeIcon = isDark
                ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:18px;height:18px;"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>'
                : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:18px;height:18px;"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';

            let cardBody = '';

            if (this.mode === 'login') {
                cardBody = `
                    <div class="bazzar-auth-tabs" role="tablist">
                        <button type="button" class="bazzar-auth-tab active" onclick="Auth.switchMode('login')">${this.t('auth.tabLogin')}</button>
                        <button type="button" class="bazzar-auth-tab" onclick="Auth.switchMode('register')">${this.t('auth.tabRegister')}</button>
                    </div>
                    <h2 class="bazzar-auth-heading">${this.t('auth.loginTitle')}</h2>
                    <p class="bazzar-auth-desc">${this.t('auth.loginDesc')}</p>
                    <div id="bazzarAuthAlert" class="bazzar-auth-alert"></div>
                    <form class="bazzar-auth-form" onsubmit="Auth.handleLogin(event)" novalidate>
                        <div class="bazzar-auth-field">
                            <label for="authLoginEmail">${this.t('auth.emailLabel')}</label>
                            <input type="email" id="authLoginEmail" autocomplete="email" placeholder="${this.t('auth.emailPlaceholder')}" required>
                        </div>
                        <div class="bazzar-auth-field">
                            <div style="display:flex;justify-content:space-between;align-items:center;">
                                <label for="authLoginPassword">${this.t('auth.passwordLabel')}</label>
                                <button type="button" class="bazzar-auth-link-btn" onclick="Auth.switchMode('forgot')">${this.t('auth.forgotLink')}</button>
                            </div>
                            <input type="password" id="authLoginPassword" autocomplete="current-password" placeholder="${this.t('auth.passwordPlaceholder')}" required>
                        </div>
                        <button type="submit" id="authLoginSubmitBtn" class="bazzar-auth-submit">${this.t('auth.btnLogin')}</button>
                    </form>
                    <div class="bazzar-auth-footer">
                        ${this.t('auth.noAccountPrompt')}
                        <button type="button" class="bazzar-auth-link-btn" onclick="Auth.switchMode('register')">${this.t('auth.tabRegister')}</button>
                    </div>
                `;
            } else if (this.mode === 'register') {
                cardBody = `
                    <div class="bazzar-auth-tabs" role="tablist">
                        <button type="button" class="bazzar-auth-tab" onclick="Auth.switchMode('login')">${this.t('auth.tabLogin')}</button>
                        <button type="button" class="bazzar-auth-tab active" onclick="Auth.switchMode('register')">${this.t('auth.tabRegister')}</button>
                    </div>
                    <h2 class="bazzar-auth-heading">${this.t('auth.registerTitle')}</h2>
                    <p class="bazzar-auth-desc">${this.t('auth.registerDesc')}</p>
                    <div id="bazzarAuthAlert" class="bazzar-auth-alert"></div>
                    <form class="bazzar-auth-form" onsubmit="Auth.handleRegister(event)" novalidate>
                        <div class="bazzar-auth-field">
                            <label for="authRegStore">${this.t('auth.storeNameLabel')}</label>
                            <input type="text" id="authRegStore" placeholder="${this.t('auth.storeNamePlaceholder')}" required>
                        </div>
                        <div class="bazzar-auth-row-2">
                            <div class="bazzar-auth-field">
                                <label for="authRegName">${this.t('auth.fullNameLabel')}</label>
                                <input type="text" id="authRegName" autocomplete="name" placeholder="${this.t('auth.fullNamePlaceholder')}" required>
                            </div>
                            <div class="bazzar-auth-field">
                                <label for="authRegPhone">${this.t('auth.phoneLabel')}</label>
                                <input type="tel" id="authRegPhone" autocomplete="tel" placeholder="${this.t('auth.phonePlaceholder')}" required>
                            </div>
                        </div>
                        <div class="bazzar-auth-field">
                            <label for="authRegEmail">${this.t('auth.emailLabel')}</label>
                            <input type="email" id="authRegEmail" autocomplete="email" placeholder="${this.t('auth.emailPlaceholder')}" required>
                        </div>
                        <div class="bazzar-auth-row-2">
                            <div class="bazzar-auth-field">
                                <label for="authRegPassword">${this.t('auth.passwordLabel')}</label>
                                <input type="password" id="authRegPassword" autocomplete="new-password" minlength="8" placeholder="${this.t('auth.passwordPlaceholder')}" required>
                            </div>
                            <div class="bazzar-auth-field">
                                <label for="authRegPasswordConfirm">${this.t('auth.passwordConfirmLabel')}</label>
                                <input type="password" id="authRegPasswordConfirm" autocomplete="new-password" minlength="8" placeholder="${this.t('auth.passwordConfirmPlaceholder')}" required>
                            </div>
                        </div>
                        <button type="submit" id="authRegSubmitBtn" class="bazzar-auth-submit">${this.t('auth.btnRegister')}</button>
                    </form>
                    <div class="bazzar-auth-footer">
                        ${this.t('auth.haveAccountPrompt')}
                        <button type="button" class="bazzar-auth-link-btn" onclick="Auth.switchMode('login')">${this.t('auth.tabLogin')}</button>
                    </div>
                `;
            } else if (this.mode === 'forgot') {
                cardBody = `
                    <h2 class="bazzar-auth-heading">${this.t('auth.forgotTitle')}</h2>
                    <p class="bazzar-auth-desc">${this.t('auth.forgotDesc')}</p>
                    <div id="bazzarAuthAlert" class="bazzar-auth-alert"></div>
                    <form class="bazzar-auth-form" onsubmit="Auth.handleForgotPassword(event)" novalidate>
                        <div class="bazzar-auth-field">
                            <label for="authForgotEmail">${this.t('auth.emailLabel')}</label>
                            <input type="email" id="authForgotEmail" autocomplete="email" placeholder="${this.t('auth.emailPlaceholder')}" required>
                        </div>
                        <button type="submit" id="authForgotSubmitBtn" class="bazzar-auth-submit">${this.t('auth.btnSendReset')}</button>
                    </form>
                    <div class="bazzar-auth-footer">
                        <button type="button" class="bazzar-auth-link-btn" onclick="Auth.switchMode('login')">← ${this.t('auth.backToLogin')}</button>
                    </div>
                `;
            } else if (this.mode === 'reset') {
                cardBody = `
                    <h2 class="bazzar-auth-heading">${this.t('auth.resetTitle')}</h2>
                    <p class="bazzar-auth-desc">${this.t('auth.resetDesc')}</p>
                    <div id="bazzarAuthAlert" class="bazzar-auth-alert"></div>
                    <form class="bazzar-auth-form" onsubmit="Auth.handleUpdatePassword(event)" novalidate>
                        <div class="bazzar-auth-field">
                            <label for="authNewPassword">${this.t('auth.newPasswordLabel')}</label>
                            <input type="password" id="authNewPassword" autocomplete="new-password" minlength="8" placeholder="${this.t('auth.passwordPlaceholder')}" required>
                        </div>
                        <div class="bazzar-auth-field">
                            <label for="authNewPasswordConfirm">${this.t('auth.newPasswordConfirmLabel')}</label>
                            <input type="password" id="authNewPasswordConfirm" autocomplete="new-password" minlength="8" placeholder="${this.t('auth.passwordConfirmPlaceholder')}" required>
                        </div>
                        <button type="submit" id="authResetSubmitBtn" class="bazzar-auth-submit">${this.t('auth.btnSavePassword')}</button>
                    </form>
                `;
            } else if (this.mode === 'store_created') {
                const safeStore = window.Utils ? Utils.escapeHtml(this.createdStoreName || (this.store && this.store.name) || '') : (this.createdStoreName || '');
                cardBody = `
                    <div class="bazzar-auth-success-box">
                        <div class="bazzar-auth-success-icon">✓</div>
                        <h2 class="bazzar-auth-heading">${this.t('auth.storeCreatedTitle')}</h2>
                        <p class="bazzar-auth-desc" style="margin-bottom: 10px;">
                            <strong>${safeStore}</strong>
                        </p>
                        <p class="bazzar-auth-desc">${this.t('auth.storeCreatedDesc')}</p>
                        <button type="button" class="bazzar-auth-submit" onclick="Auth.enterAppAfterOnboarding()">
                            ${this.t('auth.continueToApp')} →
                        </button>
                    </div>
                `;
            } else if (this.mode === 'email_confirm') {
                cardBody = `
                    <div class="bazzar-auth-success-box">
                        <div class="bazzar-auth-success-icon">✉</div>
                        <h2 class="bazzar-auth-heading">${this.t('auth.emailConfirmTitle')}</h2>
                        <p class="bazzar-auth-desc">${this.t('auth.emailConfirmDesc', { email: this.pendingEmail })}</p>
                        <button type="button" class="bazzar-auth-submit" onclick="Auth.switchMode('login')">
                            ${this.t('auth.backToLogin')}
                        </button>
                    </div>
                `;
            }

            overlay.innerHTML = `
                <div class="bazzar-auth-shell">
                    <div class="bazzar-auth-topbar">
                        <div class="bazzar-brand-row">
                            <img src="./icons/logo-shaffof.png?v=2.3.0" alt="BAZZAR" class="bazzar-brand-logo">
                            <div class="bazzar-brand-text">
                                <span class="bazzar-brand-name">${this.t('app.brand')}</span>
                                <span class="bazzar-brand-sub">${this.t('app.subtitle')}</span>
                            </div>
                        </div>
                        <button type="button" class="theme-toggle-btn" onclick="if(window.Theme){Theme.toggle();Auth._renderOverlay();}" aria-label="Kun/Tun">
                            ${themeIcon}
                        </button>
                    </div>
                    <div class="bazzar-auth-card">
                        ${cardBody}
                    </div>
                </div>
            `;
        },

        // ==========================================
        // FORM HANDLERS
        // ==========================================
        async handleLogin(event) {
            if (event) event.preventDefault();
            this._clearAlert();

            const email = (document.getElementById('authLoginEmail')?.value || '').trim().toLowerCase();
            const password = document.getElementById('authLoginPassword')?.value || '';

            if (!email || !email.includes('@')) {
                this._showAlert(this.t('auth.errEmailInvalid'), 'error');
                return;
            }
            if (password.length < 8) {
                this._showAlert(this.t('auth.errPasswordShort'), 'error');
                return;
            }

            const sb = this.getClient();
            this._setLoading('authLoginSubmitBtn', true, this.t('auth.btnLogin'));
            try {
                const { data, error } = await sb.auth.signInWithPassword({ email, password });
                if (error) throw error;

                this.session = data.session;
                this.user = data.user;
                const loaded = await this.loadUserStoreContext();
                if (!loaded) return;

                if (this.createdStoreName) {
                    this._showOverlay('store_created');
                } else {
                    this._hideOverlay();
                    this._applyAuthenticatedState();
                    this._notifyReady();
                    if (window.Utils) {
                        Utils.showToast(this.t('auth.msgWelcomeBack', { name: (this.profile && this.profile.full_name) || email }), 'success');
                    }
                }
            } catch (err) {
                this._showAlert(window.I18n.mapAuthError(err), 'error');
            } finally {
                this._setLoading('authLoginSubmitBtn', false, this.t('auth.btnLogin'));
            }
        },

        async handleRegister(event) {
            if (event) event.preventDefault();
            this._clearAlert();

            const storeName = (document.getElementById('authRegStore')?.value || '').trim();
            const fullName = (document.getElementById('authRegName')?.value || '').trim();
            const phone = (document.getElementById('authRegPhone')?.value || '').trim();
            const email = (document.getElementById('authRegEmail')?.value || '').trim().toLowerCase();
            const password = document.getElementById('authRegPassword')?.value || '';
            const passwordConfirm = document.getElementById('authRegPasswordConfirm')?.value || '';

            const digits = phone.replace(/\D/g, '');
            if (!storeName) return this._showAlert(this.t('auth.errStoreRequired'), 'error');
            if (!fullName) return this._showAlert(this.t('auth.errNameRequired'), 'error');
            if (digits.length < 9) return this._showAlert(this.t('auth.errPhoneInvalid'), 'error');
            if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return this._showAlert(this.t('auth.errEmailInvalid'), 'error');
            if (password.length < 8) return this._showAlert(this.t('auth.errPasswordShort'), 'error');
            if (password !== passwordConfirm) return this._showAlert(this.t('auth.errPasswordMismatch'), 'error');

            const sb = this.getClient();
            this._setLoading('authRegSubmitBtn', true, this.t('auth.btnRegister'));
            try {
                // 1. Email va telefon takrorlanmasligini serverda tekshirish
                const { data: uniq, error: uniqErr } = await sb.rpc('check_registration_unique', {
                    p_email: email,
                    p_phone: phone
                });
                if (!uniqErr && uniq) {
                    if (uniq.email_exists) {
                        this._showAlert(this.t('auth.errEmailExists'), 'error');
                        return;
                    }
                    if (uniq.phone_exists) {
                        this._showAlert(this.t('auth.errPhoneExists'), 'error');
                        return;
                    }
                }

                // 2. Supabase Auth orqali ro'yxatdan o'tkazish
                const redirectTo = window.location.origin + window.location.pathname;
                const { data, error } = await sb.auth.signUp({
                    email,
                    password,
                    options: {
                        emailRedirectTo: redirectTo,
                        data: {
                            full_name: fullName,
                            phone,
                            store_name: storeName
                        }
                    }
                });
                if (error) throw error;

                // Agar sessiya darhol qaytsa -> do'konni yaratamiz va "Do'koningiz ochildi" ekranini ko'rsatamiz
                if (data && data.session && data.user) {
                    this.session = data.session;
                    this.user = data.user;

                    const { error: regErr } = await sb.rpc('register_store_owner', {
                        p_store_name: storeName,
                        p_full_name: fullName,
                        p_phone: phone
                    });
                    if (regErr) throw regErr;

                    await this.loadUserStoreContext();
                    this.createdStoreName = storeName;
                    this._showOverlay('store_created');
                } else {
                    // Email tasdiqlash yoqilgan holat
                    this.pendingEmail = email;
                    this._showOverlay('email_confirm');
                }
            } catch (err) {
                this._showAlert(window.I18n.mapAuthError(err), 'error');
            } finally {
                this._setLoading('authRegSubmitBtn', false, this.t('auth.btnRegister'));
            }
        },

        enterAppAfterOnboarding() {
            this.createdStoreName = '';
            this._hideOverlay();
            this._applyAuthenticatedState();
            this._notifyReady();
            if (window.App) {
                window.App.navigateTo('dashboard', false, true);
            }
        },

        async handleForgotPassword(event) {
            if (event) event.preventDefault();
            this._clearAlert();

            const email = (document.getElementById('authForgotEmail')?.value || '').trim().toLowerCase();
            if (!email || !email.includes('@')) {
                this._showAlert(this.t('auth.errEmailInvalid'), 'error');
                return;
            }

            const sb = this.getClient();
            this._setLoading('authForgotSubmitBtn', true, this.t('auth.btnSendReset'));
            try {
                const redirectTo = window.location.origin + window.location.pathname;
                const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo });
                if (error) throw error;
                this._showAlert(this.t('auth.msgResetSent', { email }), 'success');
            } catch (err) {
                this._showAlert(window.I18n.mapAuthError(err), 'error');
            } finally {
                this._setLoading('authForgotSubmitBtn', false, this.t('auth.btnSendReset'));
            }
        },

        async handleUpdatePassword(event) {
            if (event) event.preventDefault();
            this._clearAlert();

            const pass = document.getElementById('authNewPassword')?.value || '';
            const confirm = document.getElementById('authNewPasswordConfirm')?.value || '';
            if (pass.length < 8) return this._showAlert(this.t('auth.errPasswordShort'), 'error');
            if (pass !== confirm) return this._showAlert(this.t('auth.errPasswordMismatch'), 'error');

            const sb = this.getClient();
            this._setLoading('authResetSubmitBtn', true, this.t('auth.btnSavePassword'));
            try {
                const { error } = await sb.auth.updateUser({ password: pass });
                if (error) throw error;

                if (window.Utils) Utils.showToast(this.t('auth.msgPasswordUpdated'), 'success');
                const loaded = await this.loadUserStoreContext();
                if (loaded) {
                    this._hideOverlay();
                    this._applyAuthenticatedState();
                    this._notifyReady();
                } else {
                    this.switchMode('login');
                }
            } catch (err) {
                this._showAlert(window.I18n.mapAuthError(err), 'error');
            } finally {
                this._setLoading('authResetSubmitBtn', false, this.t('auth.btnSavePassword'));
            }
        },

        logout() {
            const doSignOut = async () => {
                const sb = this.getClient();
                try {
                    if (sb) await sb.auth.signOut();
                } catch (e) {}
                this.session = null;
                this.user = null;
                this.profile = null;
                this.store = null;
                this.membership = null;
                this._updateAccountUI();
                this._showOverlay('login');
                if (window.Utils) Utils.showToast(this.t('app.loggedOut'), 'info');
            };

            if (window.Utils && typeof Utils.confirmDialog === 'function') {
                Utils.confirmDialog({
                    title: this.t('app.logoutConfirmTitle'),
                    message: this.t('app.logoutConfirmMsg'),
                    confirmText: this.t('app.logoutConfirmBtn'),
                    type: 'danger',
                    onConfirm: doSignOut
                });
            } else {
                doSignOut();
            }
        },

        // ==========================================
        // XODIMLAR VA HUQUQLAR (OWNER ONLY)
        // ==========================================
        async listStoreStaff() {
            const sb = this.getClient();
            if (!sb || !this.store) return { members: [], invites: [] };

            const [membersRes, invitesRes] = await Promise.all([
                sb.from('store_members')
                    .select('id, user_id, role, permissions, is_active, created_at')
                    .eq('store_id', this.store.id)
                    .eq('is_active', true)
                    .order('created_at', { ascending: true }),
                this.isOwner()
                    ? sb.from('store_invites')
                        .select('id, email, full_name, permissions, status, created_at')
                        .eq('store_id', this.store.id)
                        .eq('status', 'pending')
                        .order('created_at', { ascending: false })
                    : Promise.resolve({ data: [] })
            ]);

            const members = membersRes.data || [];
            const userIds = members.map(m => m.user_id);
            let profilesMap = new Map();
            if (userIds.length > 0) {
                const { data: profs } = await sb
                    .from('profiles')
                    .select('id, full_name, email, phone')
                    .in('id', userIds);
                (profs || []).forEach(p => profilesMap.set(p.id, p));
            }

            return {
                members: members.map(m => ({ ...m, profile: profilesMap.get(m.user_id) || null })),
                invites: invitesRes.data || []
            };
        },

        async inviteStaff({ email, fullName, permissions }) {
            const sb = this.getClient();
            if (!sb || !this.store || !this.isOwner()) throw new Error('PERMISSION_DENIED');

            const cleanEmail = String(email || '').trim().toLowerCase();
            if (!cleanEmail || !cleanEmail.includes('@')) throw new Error(this.t('auth.errEmailInvalid'));

            const { data, error } = await sb
                .from('store_invites')
                .insert({
                    store_id: this.store.id,
                    email: cleanEmail,
                    full_name: String(fullName || '').trim(),
                    permissions: permissions || {},
                    invited_by: this.user.id,
                    status: 'pending'
                })
                .select()
                .single();
            if (error) throw error;
            return data;
        },

        async updateMemberPermissions(memberId, permissions) {
            const sb = this.getClient();
            if (!sb || !this.isOwner()) throw new Error('PERMISSION_DENIED');
            const { error } = await sb
                .from('store_members')
                .update({ permissions, updated_at: new Date().toISOString() })
                .eq('id', memberId)
                .eq('store_id', this.store.id);
            if (error) throw error;
            return true;
        },

        async removeMember(memberId) {
            const sb = this.getClient();
            if (!sb || !this.isOwner()) throw new Error('PERMISSION_DENIED');
            const { error } = await sb
                .from('store_members')
                .delete()
                .eq('id', memberId)
                .eq('store_id', this.store.id)
                .neq('role', 'owner');
            if (error) throw error;
            return true;
        },

        async revokeInvite(inviteId) {
            const sb = this.getClient();
            if (!sb || !this.isOwner()) throw new Error('PERMISSION_DENIED');
            const { error } = await sb
                .from('store_invites')
                .update({ status: 'revoked', updated_at: new Date().toISOString() })
                .eq('id', inviteId)
                .eq('store_id', this.store.id);
            if (error) throw error;
            return true;
        },

        PERM_KEYS
    };

    window.Auth = Auth;
})();
