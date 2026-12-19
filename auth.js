/* Forensic Connect — shared auth logic for GitHub Pages + Supabase Auth v2 */
(function () {
    'use strict';

    /* Paste your Supabase Project URL + anon public key here.
       Supabase Dashboard -> Project Settings -> API
       Leave as YOUR_... to run in demo mode without a backend. */
    var SUPABASE_URL  = 'https://kezjpocqapojwbvljcxs.supabase.co';
    var SUPABASE_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imtlempwb2NxYXBvandidmxqY3hzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc3MDk0NDUsImV4cCI6MjExMzI4NTQ0NX0.2odKI56En4A0LwbqVT48BgpcKEdOP-aygkcHlN_y63E';

    var configured =
        SUPABASE_URL.indexOf('YOUR_') !== 0 &&
        SUPABASE_ANON.indexOf('YOUR_') !== 0;

    var supabase = null;

    /* GitHub Pages-safe absolute URL builder for any current path/subpath */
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

    /* ---------- UI helpers ---------- */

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

        if (lower.indexOf('invalid login credentials') !== -1) {
            return 'Incorrect email or password.';
        }
        if (lower.indexOf('email not confirmed') !== -1) {
            return 'Please verify your email before signing in. Check your inbox or resend below.';
        }
        if (lower.indexOf('user already registered') !== -1) {
            return 'An account with that email already exists. Try signing in instead.';
        }
        if (lower.indexOf('rate limit') !== -1 || lower.indexOf('too many') !== -1) {
            return 'Too many attempts. Please wait a minute and try again.';
        }
        if (lower.indexOf('password should be') !== -1) {
            return 'Password is too weak. Use at least 8 characters with mixed case and a number.';
        }
        return msg;
    }

    /* ---------- Header signed-in state ---------- */

    function updateHeaderAuthState() {
        var client = getSupabase();
        var actions = document.querySelector('.header-actions');
        if (!actions) return;

        if (!client) return;

        client.auth.getSession().then(function (result) {
            var session = result.data && result.data.session;
            if (!session) return;

            var email = session.user && session.user.email ? session.user.email : 'Account';
            actions.innerHTML =
                '<span class="sign-in" style="cursor:default;">' + email.replace(/[<>&]/g, '') + '</span>' +
                '<button type="button" class="btn btn-orange" id="fc-signout">Sign out</button>';

            var btn = document.getElementById('fc-signout');
            if (btn) {
                btn.addEventListener('click', function () {
                    client.auth.signOut({ scope: 'global' }).then(function () {
                        window.location.href = 'signin.html';
                    });
                });
            }
        });
    }

    /* ---------- Sign In ---------- */

    function initSignin() {
        var form = document.getElementById('signin-form');
        if (!form) return;

        var email = document.getElementById('email');
        var password = document.getElementById('password');
        var submit = document.getElementById('signin-submit');
        var resendRow = document.getElementById('resend-verify-row');
        var resendBtn = document.getElementById('resend-verify');

        /* Show status from URL params: ?verified=1, ?reset=1, or OAuth error */
        var params = new URLSearchParams(window.location.search);
        if (params.get('verified') === '1') {
            showAlert('Email verified. You are signed in — or sign in below.', 'success');
        }
        if (params.get('reset') === '1') {
            showAlert('Password updated. Sign in with your new password.', 'success');
        }
        if (params.get('error_description')) {
            showAlert(params.get('error_description').replace(/\+/g, ' '), 'error');
        }

        wirePasswordToggle('password', 'toggle-password');

        [email, password].forEach(function (el) {
            if (el) el.addEventListener('input', clearAlert);
        });

        if (resendBtn) {
            resendBtn.addEventListener('click', function () {
                var value = email.value.trim();
                if (!isValidEmail(value)) {
                    showAlert('Enter your email address first, then resend verification.', 'error');
                    return;
                }
                var client = getSupabase();
                if (!client) {
                    showAlert('Verification resend works once Supabase is connected.', 'info');
                    return;
                }
                resendBtn.disabled = true;
                client.auth.resend({ type: 'signup', email: value }).then(function (result) {
                    resendBtn.disabled = false;
                    if (result.error) {
                        showAlert(friendlyAuthError(result.error), 'error');
                    } else {
                        showAlert('Verification email sent. Check your inbox and spam folder.', 'success');
                    }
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
            } else {
                setFieldError('field-email', 'email-error', '');
            }

            if (!passwordValue) {
                setFieldError('field-password', 'password-error', 'Please enter your password.');
                firstInvalid = firstInvalid || password;
            } else {
                setFieldError('field-password', 'password-error', '');
            }

            if (firstInvalid) {
                firstInvalid.focus();
                return;
            }

            var client = getSupabase();
            if (!client) {
                setLoading(submit, true, 'Signing in…');
                window.setTimeout(function () {
                    setLoading(submit, false, 'Sign in');
                    showAlert(
                        'Demo mode: validation passed. Paste Supabase URL + anon key in auth.js to enable real sign-in.',
                        'success'
                    );
                }, 500);
                return;
            }

            setLoading(submit, true, 'Signing in…');

            client.auth.signInWithPassword({
                email: emailValue,
                password: passwordValue
            }).then(function (result) {
                if (result.error) {
                    setLoading(submit, false, 'Sign in');
                    var msg = friendlyAuthError(result.error);
                    showAlert(msg, 'error');
                    if (resendRow) {
                        resendRow.hidden = msg.indexOf('verify your email') === -1;
                    }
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
                if (!client) {
                    showAlert('OAuth is available once Supabase is connected.', 'info');
                    return;
                }
                client.auth.signInWithOAuth({
                    provider: provider,
                    options: {
                        redirectTo: siteUrl('index.html')
                    }
                });
            });
        });
    }

    /* ---------- Sign Up ---------- */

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
            } else {
                setFieldError('field-email', 'email-error', '');
            }

            var pwErr = passwordProblem(pwValue);
            if (pwErr) {
                setFieldError('field-password', 'password-error', pwErr);
                firstInvalid = firstInvalid || password;
            } else {
                setFieldError('field-password', 'password-error', '');
            }

            if (confirmValue !== pwValue || !confirmValue) {
                setFieldError('field-confirm', 'confirm-error', 'Passwords do not match.');
                firstInvalid = firstInvalid || confirm;
            } else {
                setFieldError('field-confirm', 'confirm-error', '');
            }

            if (terms && !terms.checked) {
                showAlert('Please agree to the Terms of use and Privacy policy.', 'error');
                firstInvalid = firstInvalid || terms;
            }

            if (firstInvalid) {
                if (firstInvalid.focus) firstInvalid.focus();
                return;
            }

            var client = getSupabase();
            if (!client) {
                setLoading(submit, true, 'Creating account…');
                window.setTimeout(function () {
                    setLoading(submit, false, 'Create free account');
                    showAlert(
                        'Demo mode: validation passed. Paste Supabase URL + anon key in auth.js to send real verification emails.',
                        'success'
                    );
                }, 500);
                return;
            }

            setLoading(submit, true, 'Creating account…');

            client.auth.signUp({
                email: emailValue,
                password: pwValue,
                options: {
                    emailRedirectTo: siteUrl('signin.html?verified=1')
                }
            }).then(function (result) {
                setLoading(submit, false, 'Create free account');
                if (result.error) {
                    showAlert(friendlyAuthError(result.error), 'error');
                    return;
                }

                if (result.data && result.data.session) {
                    window.location.href = 'index.html';
                    return;
                }

                form.reset();
                showAlert(
                    'Account created. We sent a verification link to <strong>' +
                    emailValue.replace(/[<>&]/g, '') +
                    '</strong>. Click it, then sign in.',
                    'success'
                );
            }).catch(function () {
                setLoading(submit, false, 'Create free account');
                showAlert('Network error. Please try again.', 'error');
            });
        });
    }

    /* ---------- Forgot Password ---------- */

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
                showAlert(
                    'Demo mode: reset link would be sent if the email exists. Paste Supabase URL + anon key in auth.js for real emails.',
                    'success'
                );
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
                showAlert(
                    'If an account exists for that email, a password reset link has been sent. Check your inbox and spam folder.',
                    'success'
                );
            }).catch(function () {
                setLoading(submit, false, 'Send reset link');
                showAlert('Network error. Please try again.', 'error');
            });
        });
    }

    /* ---------- Reset Password ---------- */

    function initReset() {
        var form = document.getElementById('reset-form');
        if (!form) return;

        var password = document.getElementById('password');
        var confirm = document.getElementById('password-confirm');
        var submit = document.getElementById('reset-submit');

        wirePasswordToggle('password', 'toggle-password');
        wirePasswordToggle('password-confirm', 'toggle-password-confirm');

        var client = getSupabase();

        if (!client) {
            showAlert('Demo mode: paste Supabase URL + anon key in auth.js to enable password reset.', 'info');
        } else {
            client.auth.onAuthStateChange(function (event) {
                if (event === 'PASSWORD_RECOVERY') {
                    showAlert('Recovery link verified. Enter your new password below.', 'info');
                }
            });

            client.auth.getSession().then(function (result) {
                if (!result.data || !result.data.session) {
                    showAlert(
                        'This reset link is invalid or has expired. Request a new one from the forgot password page.',
                        'error'
                    );
                    setLoading(submit, true, 'Link expired');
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
            } else {
                setFieldError('field-password', 'password-error', '');
            }

            if (confirmValue !== pwValue || !confirmValue) {
                setFieldError('field-confirm', 'confirm-error', 'Passwords do not match.');
                firstInvalid = firstInvalid || confirm;
            } else {
                setFieldError('field-confirm', 'confirm-error', '');
            }

            if (firstInvalid) {
                if (firstInvalid.focus) firstInvalid.focus();
                return;
            }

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
        updateHeaderAuthState();
    });
})();