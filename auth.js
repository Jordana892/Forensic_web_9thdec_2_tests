/* Forensic Connect — shared auth logic + clean avatar account menu */
(function () {
    'use strict';

    var SUPABASE_URL  = 'https://kezjpocqapojwbvljcxs.supabase.co';
    var SUPABASE_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imtlempwb2NxYXBvandidmxqY3hzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc3MDk0NDUsImV4cCI6MjExMzI4NTQ0NX0.2odKI56En4A0LwbqVT48BgpcKEdOP-aygkcHlN_y63E';

    var configured =
        SUPABASE_URL.indexOf('YOUR_') !== 0 &&
        SUPABASE_ANON.indexOf('YOUR_') !== 0;

    var supabase = null;

    /* ---------- 1. Inject clean styles into every page ---------- */
    (function injectAuthStyles() {
        if (document.getElementById('fc-auth-ui-styles')) return;
        var style = document.createElement('style');
        style.id = 'fc-auth-ui-styles';
        style.textContent = `
            /* Never show a Settings tab in the main nav */
            #nav-settings-link { display: none !important; }

            .fc-account {
                position: relative;
                display: inline-flex;
                align-items: center;
                font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
            }
            .fc-account-btn {
                width: 38px;
                height: 38px;
                padding: 0;
                border-radius: 50%;
                border: 1px solid #e2e8f0;
                background: #f8fafc;
                color: #0f172a;
                cursor: pointer;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                transition: border-color .15s ease, box-shadow .15s ease, background .15s ease;
            }
            .fc-account-btn:hover,
            .fc-account-btn[aria-expanded="true"] {
                border-color: #cbd5e1;
                background: #f1f5f9;
                box-shadow: 0 0 0 3px rgba(15, 23, 42, .06);
            }
            .fc-account-avatar {
                width: 32px;
                height: 32px;
                border-radius: 50%;
                background: #0f172a;
                color: #ffffff;
                font-family: Poppins, Inter, sans-serif;
                font-weight: 700;
                font-size: 13px;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                line-height: 1;
                user-select: none;
            }
            .fc-account-dropdown {
                position: absolute;
                top: calc(100% + 10px);
                right: 0;
                width: 244px;
                background: #ffffff;
                color: #0f172a;
                border: 1px solid #e2e8f0;
                border-radius: 14px;
                box-shadow: 0 12px 32px rgba(15, 23, 42, .12), 0 2px 6px rgba(15, 23, 42, .05);
                padding: 8px;
                z-index: 99999;
                box-sizing: border-box;
                text-align: left;
            }
            .fc-account-dropdown[hidden] {
                display: none !important;
            }
            .fc-account-head {
                display: flex;
                align-items: center;
                gap: 10px;
                padding: 8px 8px 10px;
            }
            .fc-account-meta {
                min-width: 0;
                flex: 1;
            }
            .fc-account-name {
                font-size: 13.5px;
                font-weight: 600;
                color: #0f172a;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
            }
            .fc-account-email {
                font-size: 12px;
                color: #64748b;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
            }
            .fc-account-divider {
                height: 1px;
                background: #f1f5f9;
                margin: 4px 6px;
            }
            .fc-account-item {
                display: flex;
                align-items: center;
                gap: 10px;
                width: 100%;
                box-sizing: border-box;
                padding: 9px 10px;
                border-radius: 9px;
                border: none;
                background: transparent;
                color: #334155;
                font-family: inherit;
                font-size: 13.5px;
                font-weight: 500;
                text-decoration: none;
                cursor: pointer;
                text-align: left;
                transition: background .12s ease, color .12s ease;
            }
            .fc-account-item:hover {
                background: #f8fafc;
                color: #0f172a;
            }
            .fc-account-item.is-danger {
                color: #dc2626;
            }
            .fc-account-item.is-danger:hover {
                background: #fef2f2;
                color: #b91c1c;
            }
            .fc-account-item svg {
                flex-shrink: 0;
                opacity: .85;
            }
        `;
        (document.head || document.documentElement).appendChild(style);
    })();

    /* ---------- 2. Recovery redirect to reset-password.html ---------- */
    (function redirectRecoveryToResetPage() {
        var path = window.location.pathname || '';
        var isResetPage = /reset-password\.html$/i.test(path);
        var hash = window.location.hash || '';
        var search = window.location.search || '';
        var isRecovery =
            hash.indexOf('type=recovery') !== -1 ||
            search.indexOf('type=recovery') !== -1;

        if (!isResetPage && isRecovery) {
            window.location.replace('reset-password.html' + search + hash);
        }
    })();

    function siteUrl(file) {
        return new URL(file, window.location.href).href;
    }

    function getSupabase() {
        if (!configured) return null;
        if (supabase) return supabase;
        if (!window.supabase || !window.supabase.createClient) return null;

        supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON, {
            auth: {
                persistSession: true,
                autoRefreshToken: true,
                detectSessionInUrl: true
            }
        });
        return supabase;
    }

    function escapeHtml(str) {
        return String(str || '').replace(/[&<>"']/g, function (m) {
            return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[m];
        });
    }

    /* ---------- 3. Profile helpers ---------- */
    function profileStorageKey(email) {
        return 'fc_profile_' + (email || 'guest').toLowerCase();
    }

    function loadLocalProfile(email) {
        try {
            var raw = localStorage.getItem(profileStorageKey(email));
            return raw ? JSON.parse(raw) : {};
        } catch (e) { return {}; }
    }

    function saveLocalProfile(email, data) {
        try { localStorage.setItem(profileStorageKey(email), JSON.stringify(data)); } catch (e) {}
    }

    function getUserProfile(user) {
        var email = (user && user.email) ? user.email : '';
        var meta = (user && user.user_metadata) ? user.user_metadata : {};
        var local = loadLocalProfile(email);

        var displayName =
            meta.display_name ||
            local.display_name ||
            (email ? email.split('@')[0] : 'Member');

        return {
            display_name: displayName,
            email: email,
            bio: meta.bio || local.bio || '',
            default_category: meta.default_category || local.default_category || 'Programming',
            default_visibility: meta.default_visibility || local.default_visibility || 'Public'
        };
    }

    function getInitial(name, email) {
        var source = (name && name.trim()) ? name.trim() : (email || 'U');
        return source.charAt(0).toUpperCase();
    }

    /* ---------- 4. Standard auth helpers ---------- */
    function showAlert(message, type) {
        var box = document.getElementById('auth-alert');
        if (!box) return;
        box.innerHTML = message;
        box.className = 'auth-alert ' + (
            type === 'success' ? 'is-success' :
            type === 'info'    ? 'is-info'    : 'is-error'
        );
        box.hidden = false;
    }

    function clearAlert() {
        var box = document.getElementById('auth-alert');
        if (!box) return;
        box.hidden = true;
        box.textContent = '';
    }

    function setFieldError(fieldId, errorId, message) {
        var field = document.getElementById(fieldId);
        var error = document.getElementById(errorId);
        if (!field || !error) return;
        if (message) {
            field.classList.add('has-error');
            error.textContent = message;
        } else {
            field.classList.remove('has-error');
            error.textContent = '';
        }
    }

    function isValidEmail(value) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
    }

    function setLoading(btn, loading, label) {
        if (!btn) return;
        btn.disabled = !!loading;
        if (label) btn.textContent = label;
    }

    function wirePasswordToggle(inputId, btnId) {
        var input = document.getElementById(inputId);
        var btn = document.getElementById(btnId);
        if (!input || !btn) return;

        btn.addEventListener('click', function () {
            var hidden = input.type === 'password';
            input.type = hidden ? 'text' : 'password';
            btn.textContent = hidden ? 'Hide' : 'Show';
            btn.setAttribute('aria-label', hidden ? 'Hide password' : 'Show password');
            btn.setAttribute('aria-pressed', hidden ? 'true' : 'false');
            input.focus();
        });
    }

    function passwordProblem(pw) {
        if (!pw) return 'Please enter a password.';
        if (pw.length < 8) return 'Password must be at least 8 characters.';
        if (!/[a-z]/.test(pw) || !/[A-Z]/.test(pw) || !/[0-9]/.test(pw)) {
            return 'Use uppercase, lowercase, and a number.';
        }
        return '';
    }

    function friendlyAuthError(error) {
        var msg = (error && error.message) ? error.message : 'Something went wrong. Please try again.';
        var lower = msg.toLowerCase();

        if (lower.indexOf('invalid login credentials') !== -1) return 'Incorrect email or password.';
        if (lower.indexOf('email not confirmed') !== -1) return 'Please verify your email before signing in.';
        if (lower.indexOf('user already registered') !== -1) return 'An account with that email already exists. Try signing in instead.';
        if (lower.indexOf('rate limit') !== -1 || lower.indexOf('too many') !== -1) return 'Too many attempts. Please wait a minute and try again.';
        if (lower.indexOf('password should be') !== -1) return 'Password is too weak. Use at least 8 characters with mixed case and a number.';
        if (lower.indexOf('expired') !== -1) return 'This link has expired. Please request a new password reset email.';
        return msg;
    }

    /* ---------- 5. Clean minimal avatar + white dropdown ---------- */
    function buildAccountMenuHTML(profile) {
        var initial = escapeHtml(getInitial(profile.display_name, profile.email));
        var safeName = escapeHtml(profile.display_name);
        var safeEmail = escapeHtml(profile.email);

        return (
            '<div class="fc-account" id="fc-account-wrap">' +
                '<button type="button" class="fc-account-btn" id="fc-account-trigger" aria-haspopup="true" aria-expanded="false" aria-label="Account menu" title="' + safeName + '">' +
                    '<span class="fc-account-avatar">' + initial + '</span>' +
                '</button>' +

                '<div class="fc-account-dropdown" id="fc-account-dropdown" role="menu" hidden>' +
                    '<div class="fc-account-head">' +
                        '<span class="fc-account-avatar">' + initial + '</span>' +
                        '<div class="fc-account-meta">' +
                            '<div class="fc-account-name">' + safeName + '</div>' +
                            '<div class="fc-account-email" title="' + safeEmail + '">' + safeEmail + '</div>' +
                        '</div>' +
                    '</div>' +
                    '<div class="fc-account-divider"></div>' +
                    '<a href="settings.html" class="fc-account-item" role="menuitem">' +
                        '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>' +
                        '<span>Settings</span>' +
                    '</a>' +
                    '<a href="contact.html" class="fc-account-item" role="menuitem">' +
                        '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>' +
                        '<span>Help &amp; Feedback</span>' +
                    '</a>' +
                    '<div class="fc-account-divider"></div>' +
                    '<button type="button" class="fc-account-item is-danger" id="fc-signout" role="menuitem">' +
                        '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>' +
                        '<span>Log out</span>' +
                    '</button>' +
                '</div>' +
            '</div>'
        );
    }

    function wireAccountMenu(client) {
        var trigger = document.getElementById('fc-account-trigger');
        var dropdown = document.getElementById('fc-account-dropdown');
        var wrap = document.getElementById('fc-account-wrap');
        var signoutBtn = document.getElementById('fc-signout');
        if (!trigger || !dropdown) return;

        function closeMenu() {
            dropdown.hidden = true;
            trigger.setAttribute('aria-expanded', 'false');
        }

        trigger.addEventListener('click', function (e) {
            e.stopPropagation();
            var isHidden = dropdown.hidden;
            dropdown.hidden = !isHidden;
            trigger.setAttribute('aria-expanded', isHidden ? 'true' : 'false');
        });

        document.addEventListener('click', function (e) {
            if (wrap && !wrap.contains(e.target)) closeMenu();
        });

        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') closeMenu();
        });

        if (signoutBtn) {
            signoutBtn.addEventListener('click', function () {
                if (client) {
                    client.auth.signOut({ scope: 'global' }).then(function () {
                        window.location.href = 'signin.html';
                    });
                } else {
                    window.location.href = 'signin.html';
                }
            });
        }
    }

    function applyAuthUI(session) {
        var actions = document.querySelector('.header-actions');
        var client = getSupabase();

        /* Make sure no Settings link is added/shown in the main nav */
        var navSettings = document.getElementById('nav-settings-link');
        if (navSettings) navSettings.hidden = true;

        if (session && session.user) {
            var user = session.user;
            var profile = getUserProfile(user);

            if (actions && !document.getElementById('fc-account-wrap')) {
                actions.innerHTML = buildAccountMenuHTML(profile);
                wireAccountMenu(client);
            } else if (actions && document.getElementById('fc-account-wrap')) {
                var initial = getInitial(profile.display_name, profile.email);
                actions.querySelectorAll('.fc-account-avatar').forEach(function (el) {
                    el.textContent = initial;
                });
                var nameEl = actions.querySelector('.fc-account-name');
                var emailEl = actions.querySelector('.fc-account-email');
                if (nameEl) nameEl.textContent = profile.display_name;
                if (emailEl) emailEl.textContent = profile.email;
            }
        } else {
            if (actions) {
                actions.innerHTML =
                    '<a href="signin.html" class="sign-in">Sign in</a>' +
                    '<a href="signup.html" class="btn btn-orange">Subscribe free</a>';
            }
        }

        document.querySelectorAll('[data-auth-only]').forEach(function (el) { el.hidden = !session; });
        document.querySelectorAll('[data-guest-only]').forEach(function (el) { el.hidden = !!session; });
    }

    function updateHeaderAuthState() {
        var client = getSupabase();
        if (!client) {
            applyAuthUI(null);
            return;
        }

        client.auth.getSession().then(function (result) {
            var session = result.data && result.data.session;
            applyAuthUI(session || null);
        });

        client.auth.onAuthStateChange(function (event, session) {
            if (event === 'PASSWORD_RECOVERY') {
                if (!/reset-password\.html$/i.test(window.location.pathname)) {
                    window.location.replace('reset-password.html');
                }
                return;
            }
            applyAuthUI(session || null);
        });
    }

    /* ---------- 6. Settings Page ---------- */
    function initSettings() {
        var form = document.getElementById('settings-form');
        if (!form) return;

        var avatarEl = document.getElementById('settings-avatar');
        var displayNameEl = document.getElementById('settings-display-name');
        var emailEl = document.getElementById('settings-email');
        var bioEl = document.getElementById('settings-bio');
        var categoryEl = document.getElementById('settings-default-category');
        var visibilityEl = document.getElementById('settings-default-visibility');
        var saveBtn = document.getElementById('save-profile-btn');
        var signoutBtn = document.getElementById('settings-signout-btn');
        var resetBtn = document.getElementById('settings-reset-btn');
        var guestNotice = document.getElementById('settings-guest-notice');

        var newPwEl = document.getElementById('settings-new-password');
        var confirmPwEl = document.getElementById('settings-confirm-password');
        var changePwBtn = document.getElementById('settings-change-password-btn');

        var client = getSupabase();

        function populate(user) {
            var profile = getUserProfile(user);
            if (avatarEl) avatarEl.textContent = getInitial(profile.display_name, profile.email);
            if (displayNameEl) displayNameEl.value = profile.display_name;
            if (emailEl) emailEl.value = profile.email;
            if (bioEl) bioEl.value = profile.bio;
            if (categoryEl) categoryEl.value = profile.default_category;
            if (visibilityEl) visibilityEl.value = profile.default_visibility;
        }

        if (displayNameEl && avatarEl) {
            displayNameEl.addEventListener('input', function () {
                avatarEl.textContent = getInitial(displayNameEl.value, emailEl ? emailEl.value : '');
            });
        }

        if (!client) {
            populate({ email: 'demo@forensicconnect.podu.dev', user_metadata: {} });
            if (guestNotice) {
                guestNotice.hidden = false;
                guestNotice.textContent = 'Demo mode: connect Supabase to save profile changes.';
            }
        } else {
            client.auth.getSession().then(function (result) {
                var session = result.data && result.data.session;
                if (!session) {
                    if (guestNotice) {
                        guestNotice.hidden = false;
                        guestNotice.innerHTML = 'You are not signed in. <a href="signin.html" class="text-link">Sign in</a> to manage your profile and settings.';
                    }
                    form.querySelectorAll('input, textarea, select, button').forEach(function (el) { el.disabled = true; });
                    return;
                }
                if (guestNotice) guestNotice.hidden = true;
                populate(session.user);
            });
        }

        form.addEventListener('submit', function (event) {
            event.preventDefault();
            clearAlert();

            var displayName = displayNameEl ? displayNameEl.value.trim() : '';
            var bio = bioEl ? bioEl.value.trim() : '';
            var category = categoryEl ? categoryEl.value : 'Programming';
            var visibility = visibilityEl ? visibilityEl.value : 'Public';

            if (!displayName) {
                showAlert('Please enter a display name.', 'error');
                if (displayNameEl) displayNameEl.focus();
                return;
            }

            var payload = {
                display_name: displayName,
                bio: bio,
                default_category: category,
                default_visibility: visibility
            };

            var activeClient = getSupabase();
            if (!activeClient) {
                saveLocalProfile('demo@forensicconnect.podu.dev', payload);
                showAlert('Profile saved (demo mode).', 'success');
                return;
            }

            activeClient.auth.getSession().then(function (result) {
                var session = result.data && result.data.session;
                if (!session || !session.user) {
                    showAlert('Please sign in to save your profile.', 'error');
                    return;
                }

                saveLocalProfile(session.user.email || '', payload);
                setLoading(saveBtn, true, 'Saving…');

                activeClient.auth.updateUser({ data: payload }).then(function (updateResult) {
                    setLoading(saveBtn, false, 'Save profile');
                    if (updateResult.error) {
                        showAlert(friendlyAuthError(updateResult.error), 'error');
                        return;
                    }
                    showAlert('Profile and preferences saved.', 'success');
                    applyAuthUI(updateResult.data && updateResult.data.user
                        ? { user: updateResult.data.user }
                        : session);
                }).catch(function () {
                    setLoading(saveBtn, false, 'Save profile');
                    showAlert('Network error while saving. Please try again.', 'error');
                });
            });
        });

        if (changePwBtn) {
            changePwBtn.addEventListener('click', function () {
                clearAlert();
                var pw = newPwEl ? newPwEl.value : '';
                var confirmPw = confirmPwEl ? confirmPwEl.value : '';
                var err = passwordProblem(pw);
                if (err) { showAlert(err, 'error'); return; }
                if (pw !== confirmPw) { showAlert('Passwords do not match.', 'error'); return; }

                var activeClient = getSupabase();
                if (!activeClient) {
                    showAlert('Demo mode: password would be updated once Supabase is connected.', 'success');
                    return;
                }

                setLoading(changePwBtn, true, 'Updating…');
                activeClient.auth.updateUser({ password: pw }).then(function (res) {
                    setLoading(changePwBtn, false, 'Update password');
                    if (res.error) { showAlert(friendlyAuthError(res.error), 'error'); return; }
                    if (newPwEl) newPwEl.value = '';
                    if (confirmPwEl) confirmPwEl.value = '';
                    showAlert('Password updated successfully.', 'success');
                }).catch(function () {
                    setLoading(changePwBtn, false, 'Update password');
                    showAlert('Network error while updating password.', 'error');
                });
            });
        }

        if (signoutBtn) {
            signoutBtn.addEventListener('click', function () {
                var activeClient = getSupabase();
                if (!activeClient) { window.location.href = 'signin.html'; return; }
                activeClient.auth.signOut({ scope: 'global' }).then(function () {
                    window.location.href = 'signin.html';
                });
            });
        }

        if (resetBtn) {
            resetBtn.addEventListener('click', function () {
                var activeClient = getSupabase();
                var email = emailEl ? emailEl.value.trim() : '';
                if (!activeClient || !isValidEmail(email)) {
                    showAlert('Sign in with a valid email to request a password reset.', 'error');
                    return;
                }
                activeClient.auth.resetPasswordForEmail(email, {
                    redirectTo: siteUrl('reset-password.html')
                }).then(function (res) {
                    if (res.error) showAlert(friendlyAuthError(res.error), 'error');
                    else showAlert('Password reset link sent to your email.', 'success');
                });
            });
        }
    }

    /* ---------- 7. Sign In / Sign Up / Forgot / Reset ---------- */
    function initSignin() {
        var form = document.getElementById('signin-form');
        if (!form) return;

        var email = document.getElementById('email');
        var password = document.getElementById('password');
        var submit = document.getElementById('signin-submit');
        var resendRow = document.getElementById('resend-verify-row');
        var resendBtn = document.getElementById('resend-verify');

        var params = new URLSearchParams(window.location.search);
        if (params.get('verified') === '1') showAlert('Email verified. You are signed in — or sign in below.', 'success');
        if (params.get('reset') === '1') showAlert('Password updated. Sign in with your new password.', 'success');
        if (params.get('error_description')) showAlert(params.get('error_description').replace(/\+/g, ' '), 'error');

        wirePasswordToggle('password', 'toggle-password');
        [email, password].forEach(function (el) { if (el) el.addEventListener('input', clearAlert); });

        if (resendBtn) {
            resendBtn.addEventListener('click', function () {
                var value = email.value.trim();
                if (!isValidEmail(value)) { showAlert('Enter your email address first.', 'error'); return; }
                var client = getSupabase();
                if (!client) { showAlert('Verification resend works once Supabase is connected.', 'info'); return; }
                resendBtn.disabled = true;
                client.auth.resend({ type: 'signup', email: value }).then(function (result) {
                    resendBtn.disabled = false;
                    if (result.error) showAlert(friendlyAuthError(result.error), 'error');
                    else showAlert('Verification email sent. Check your inbox and spam folder.', 'success');
                });
            });
        }

        form.addEventListener('submit', function (event) {
            event.preventDefault();
            clearAlert();

            var emailValue = email.value.trim();
            var passwordValue = password.value;
            var firstInvalid = null;

            if (!emailValue) {
                setFieldError('field-email', 'email-error', 'Please enter your email address.');
                firstInvalid = firstInvalid || email;
            } else if (!isValidEmail(emailValue)) {
                setFieldError('field-email', 'email-error', 'That email address doesn’t look right.');
                firstInvalid = firstInvalid || email;
            } else setFieldError('field-email', 'email-error', '');

            if (!passwordValue) {
                setFieldError('field-password', 'password-error', 'Please enter your password.');
                firstInvalid = firstInvalid || password;
            } else setFieldError('field-password', 'password-error', '');

            if (firstInvalid) { firstInvalid.focus(); return; }

            var client = getSupabase();
            if (!client) {
                setLoading(submit, true, 'Signing in…');
                window.setTimeout(function () {
                    setLoading(submit, false, 'Sign in');
                    showAlert('Demo mode: validation passed.', 'success');
                }, 500);
                return;
            }

            setLoading(submit, true, 'Signing in…');

            client.auth.signInWithPassword({ email: emailValue, password: passwordValue }).then(function (result) {
                if (result.error) {
                    setLoading(submit, false, 'Sign in');
                    var msg = friendlyAuthError(result.error);
                    showAlert(msg, 'error');
                    if (resendRow) resendRow.hidden = msg.indexOf('verify your email') === -1;
                    return;
                }
                window.location.href = 'index.html';
            }).catch(function () {
                setLoading(submit, false, 'Sign in');
                showAlert('Network error. Please try again.', 'error');
            });
        });

        document.querySelectorAll('[data-oauth]').forEach(function (btn) {
            btn.addEventListener('click', function (event) {
                event.preventDefault();
                var provider = btn.getAttribute('data-oauth');
                var client = getSupabase();
                if (!client) { showAlert('OAuth is available once Supabase is connected.', 'info'); return; }
                client.auth.signInWithOAuth({ provider: provider, options: { redirectTo: siteUrl('index.html') } });
            });
        });
    }

    function initSignup() {
        var form = document.getElementById('signup-form');
        if (!form) return;

        var email = document.getElementById('email');
        var password = document.getElementById('password');
        var confirm = document.getElementById('password-confirm');
        var terms = document.getElementById('terms');
        var submit = document.getElementById('signup-submit');

        wirePasswordToggle('password', 'toggle-password');
        wirePasswordToggle('password-confirm', 'toggle-password-confirm');

        form.addEventListener('submit', function (event) {
            event.preventDefault();
            clearAlert();

            var emailValue = email.value.trim();
            var pwValue = password.value;
            var confirmValue = confirm.value;
            var firstInvalid = null;

            if (!isValidEmail(emailValue)) {
                setFieldError('field-email', 'email-error', 'Enter a valid email address.');
                firstInvalid = firstInvalid || email;
            } else setFieldError('field-email', 'email-error', '');

            var pwErr = passwordProblem(pwValue);
            if (pwErr) {
                setFieldError('field-password', 'password-error', pwErr);
                firstInvalid = firstInvalid || password;
            } else setFieldError('field-password', 'password-error', '');

            if (confirmValue !== pwValue || !confirmValue) {
                setFieldError('field-confirm', 'confirm-error', 'Passwords do not match.');
                firstInvalid = firstInvalid || confirm;
            } else setFieldError('field-confirm', 'confirm-error', '');

            if (terms && !terms.checked) {
                showAlert('Please agree to the Terms of use and Privacy policy.', 'error');
                firstInvalid = firstInvalid || terms;
            }

            if (firstInvalid) { if (firstInvalid.focus) firstInvalid.focus(); return; }

            var client = getSupabase();
            if (!client) {
                setLoading(submit, true, 'Creating account…');
                window.setTimeout(function () {
                    setLoading(submit, false, 'Create free account');
                    showAlert('Demo mode: validation passed.', 'success');
                }, 500);
                return;
            }

            setLoading(submit, true, 'Creating account…');

            client.auth.signUp({
                email: emailValue,
                password: pwValue,
                options: { emailRedirectTo: siteUrl('signin.html?verified=1') }
            }).then(function (result) {
                setLoading(submit, false, 'Create free account');
                if (result.error) { showAlert(friendlyAuthError(result.error), 'error'); return; }

                if (result.data && result.data.session) {
                    window.location.href = 'index.html';
                    return;
                }

                form.reset();
                showAlert('Account created. We sent a verification link to <strong>' +
                    emailValue.replace(/[<>&]/g, '') + '</strong>. Click it, then sign in.', 'success');
            }).catch(function () {
                setLoading(submit, false, 'Create free account');
                showAlert('Network error. Please try again.', 'error');
            });
        });
    }

    function initForgot() {
        var form = document.getElementById('forgot-form');
        if (!form) return;

        var email = document.getElementById('email');
        var submit = document.getElementById('forgot-submit');

        form.addEventListener('submit', function (event) {
            event.preventDefault();
            clearAlert();

            var emailValue = email.value.trim();
            if (!isValidEmail(emailValue)) {
                setFieldError('field-email', 'email-error', 'Enter a valid email address.');
                email.focus();
                return;
            }
            setFieldError('field-email', 'email-error', '');

            var client = getSupabase();
            if (!client) {
                showAlert('Demo mode: reset link would be sent if the email exists.', 'success');
                return;
            }

            setLoading(submit, true, 'Sending…');

            client.auth.resetPasswordForEmail(emailValue, {
                redirectTo: siteUrl('reset-password.html')
            }).then(function (result) {
                setLoading(submit, false, 'Send reset link');
                if (result.error && result.error.message &&
                    result.error.message.toLowerCase().indexOf('rate limit') !== -1) {
                    showAlert('Too many requests. Wait a minute and try again.', 'error');
                    return;
                }
                form.reset();
                showAlert('If an account exists for that email, a password reset link has been sent. Check your inbox and spam folder.', 'success');
            }).catch(function () {
                setLoading(submit, false, 'Send reset link');
                showAlert('Network error. Please try again.', 'error');
            });
        });
    }

    function initReset() {
        var form = document.getElementById('reset-form');
        if (!form) return;

        var password = document.getElementById('password');
        var confirm = document.getElementById('password-confirm');
        var submit = document.getElementById('reset-submit');

        wirePasswordToggle('password', 'toggle-password');
        wirePasswordToggle('password-confirm', 'toggle-password-confirm');

        var client = getSupabase();
        var hasRecoverySession = false;

        if (!client) {
            showAlert('Demo mode: paste Supabase URL + anon key in auth.js to enable password reset.', 'info');
        } else {
            var hash = window.location.hash || '';
            var search = window.location.search || '';
            if (hash.indexOf('error_description=') !== -1) {
                var match = hash.match(/error_description=([^&]+)/);
                if (match) showAlert(decodeURIComponent(match[1].replace(/\+/g, ' ')), 'error');
            } else if (search.indexOf('error_description=') !== -1) {
                var params = new URLSearchParams(search);
                showAlert(params.get('error_description').replace(/\+/g, ' '), 'error');
            }

            client.auth.onAuthStateChange(function (event, session) {
                if (event === 'PASSWORD_RECOVERY' || (session && session.user)) {
                    hasRecoverySession = true;
                    showAlert('Recovery link verified. Enter your new password below.', 'info');
                }
            });

            client.auth.getSession().then(function (result) {
                var session = result.data && result.data.session;
                if (session) {
                    hasRecoverySession = true;
                    showAlert('Recovery link verified. Enter your new password below.', 'info');
                } else {
                    window.setTimeout(function () {
                        client.auth.getSession().then(function (r2) {
                            var s2 = r2.data && r2.data.session;
                            if (s2 || hasRecoverySession) {
                                hasRecoverySession = true;
                                showAlert('Recovery link verified. Enter your new password below.', 'info');
                            } else {
                                showAlert('No active recovery session found. Open the reset link from your email, or request a new one from the Forgot Password page.', 'error');
                            }
                        });
                    }, 800);
                }
            });
        }

        form.addEventListener('submit', function (event) {
            event.preventDefault();
            clearAlert();

            var pwValue = password.value;
            var confirmValue = confirm.value;
            var firstInvalid = null;

            var pwErr = passwordProblem(pwValue);
            if (pwErr) {
                setFieldError('field-password', 'password-error', pwErr);
                firstInvalid = firstInvalid || password;
            } else setFieldError('field-password', 'password-error', '');

            if (confirmValue !== pwValue || !confirmValue) {
                setFieldError('field-confirm', 'confirm-error', 'Passwords do not match.');
                firstInvalid = firstInvalid || confirm;
            } else setFieldError('field-confirm', 'confirm-error', '');

            if (firstInvalid) { if (firstInvalid.focus) firstInvalid.focus(); return; }

            if (!client) {
                showAlert('Demo mode: password would be updated once Supabase is connected.', 'success');
                return;
            }

            setLoading(submit, true, 'Updating…');

            client.auth.updateUser({ password: pwValue }).then(function (result) {
                if (result.error) {
                    setLoading(submit, false, 'Update password');
                    showAlert(friendlyAuthError(result.error), 'error');
                    return;
                }
                return client.auth.signOut({ scope: 'global' }).then(function () {
                    showAlert('Password updated. Redirecting to sign in…', 'success');
                    window.setTimeout(function () {
                        window.location.href = 'signin.html?reset=1';
                    }, 1200);
                });
            }).catch(function () {
                setLoading(submit, false, 'Update password');
                showAlert('Network error. Please try again.', 'error');
            });
        });
    }

    document.addEventListener('DOMContentLoaded', function () {
        initSignin();
        initSignup();
        initForgot();
        initReset();
        initSettings();
        updateHeaderAuthState();
    });
})();