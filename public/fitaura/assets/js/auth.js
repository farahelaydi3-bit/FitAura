/* Laravel + Sanctum account flow for FITAURA. */
(function () {
    'use strict';

    var page = window.location.pathname;
    if (/\/pages\/auth\/(login|signup)\.html$/.test(page)) {
        window.location.replace(page.endsWith('signup.html') ? '/register' : '/login');
        return;
    }

    function cookie(name) {
        var prefix = name + '=';
        var entry = document.cookie.split('; ').find(function (part) { return part.indexOf(prefix) === 0; });
        return entry ? decodeURIComponent(entry.slice(prefix.length)) : '';
    }

    async function request(url, options) {
        await fetch('/sanctum/csrf-cookie', { credentials: 'same-origin' });
        var headers = { 'Accept': 'application/json', 'Content-Type': 'application/json' };
        var xsrf = cookie('XSRF-TOKEN');
        if (xsrf) headers['X-XSRF-TOKEN'] = xsrf;
        var response = await fetch(url, Object.assign({
            method: 'POST',
            credentials: 'same-origin',
            headers: headers
        }, options || {}));
        var data = await response.json().catch(function () { return {}; });
        if (!response.ok) {
            var error = new Error(data.message || 'Something went wrong. Please try again.');
            error.data = data;
            throw error;
        }
        return data;
    }

    function saveUser(user) {
        try {
            localStorage.setItem('fitaura:name', user.name);
            localStorage.setItem('fitaura:email', user.email);
            localStorage.removeItem('fitaura:session');
        } catch (e) { /* The server session remains the source of truth. */ }
    }

    function redirectAfterAuth(user) {
        if (!user || !user.onboarding_completed_at) {
            window.location.assign('/fitaura/pages/auth/onboarding.html');
            return;
        }
        var next = new URLSearchParams(window.location.search).get('next');
        if (next && /^(\.\.\/|\.\/)[a-zA-Z0-9_./-]+\.html$/.test(next)) {
            window.location.assign(next);
            return;
        }
        window.location.assign('/fitaura/pages/app/dashboard.html');
    }

    function showError(form, message, errors) {
        var alert = form.querySelector('#form-alert');
        if (alert) {
            alert.textContent = message;
            alert.classList.add('show');
        }
        if (!errors) return;
        Object.keys(errors).forEach(function (key) {
            var input = form.querySelector('[name="' + key + '"]');
            if (!input) return;
            var field = input.closest('.field');
            if (!field) return;
            field.classList.add('invalid');
            var hint = field.querySelector('.error');
            if (hint) hint.textContent = errors[key][0];
        });
    }

    function clearErrors(form) {
        var alert = form.querySelector('#form-alert');
        if (alert) alert.classList.remove('show');
        form.querySelectorAll('.field.invalid').forEach(function (field) {
            field.classList.remove('invalid');
            var hint = field.querySelector('.error');
            if (hint) hint.textContent = '';
        });
    }

    function setBusy(form, busy) {
        var button = form.querySelector('[type="submit"]');
        if (!button) return;
        button.disabled = busy;
        button.setAttribute('aria-busy', String(busy));
    }

    document.querySelectorAll('.toggle-pw').forEach(function (button) {
        button.addEventListener('click', function () {
            var input = button.parentElement.querySelector('input');
            var visible = input.type === 'password';
            input.type = visible ? 'text' : 'password';
            button.classList.toggle('on', visible);
            button.setAttribute('aria-label', visible ? 'Hide password' : 'Show password');
        });
    });

    var signup = document.getElementById('signup-form');
    if (signup) {
        signup.addEventListener('input', function (event) {
            var field = event.target.closest('.field');
            if (field) {
                field.classList.remove('invalid');
                var hint = field.querySelector('.error');
                if (hint) hint.textContent = '';
            }
            if (event.target.name === 'password') {
                var level = 0;
                var value = event.target.value;
                if (value.length >= 8) level++;
                if (/[a-z]/.test(value) && /[A-Z]/.test(value)) level++;
                if (/\d/.test(value)) level++;
                if (/[^a-zA-Z0-9]/.test(value)) level++;
                var meter = document.getElementById('strength');
                if (meter) meter.dataset.level = String(level);
            }
        });
        signup.addEventListener('submit', async function (event) {
            event.preventDefault();
            clearErrors(signup);
            if (!signup.checkValidity()) { signup.reportValidity(); return; }
            var form = new FormData(signup);
            var payload = {
                name: String(form.get('name')).trim(),
                email: String(form.get('email')).trim(),
                password: form.get('password'),
                password_confirmation: form.get('password_confirmation'),
                terms: Boolean(form.get('terms'))
            };
            setBusy(signup, true);
            try {
                var result = await request('/api/auth/register', { body: JSON.stringify(payload) });
                saveUser(result.user);
                try {
                    localStorage.removeItem('fitaura:onboarded');
                    localStorage.removeItem('fitaura:styles');
                    localStorage.removeItem('fitaura:occasions');
                    localStorage.removeItem('fitaura:city');
                } catch (e) { }
                redirectAfterAuth(result.user);
            } catch (error) {
                showError(signup, error.message, error.data && error.data.errors);
            } finally {
                setBusy(signup, false);
            }
        });
    }

    var login = document.getElementById('login-form');
    if (login) {
        login.addEventListener('input', function (event) {
            var field = event.target.closest('.field');
            if (!field) return;
            field.classList.remove('invalid');
            var hint = field.querySelector('.error');
            if (hint) hint.textContent = '';
        });
        login.addEventListener('submit', async function (event) {
            event.preventDefault();
            clearErrors(login);
            if (!login.checkValidity()) { login.reportValidity(); return; }
            var form = new FormData(login);
            var payload = {
                email: String(form.get('email')).trim(),
                password: form.get('password'),
                remember: Boolean(form.get('remember'))
            };
            setBusy(login, true);
            try {
                var result = await request('/api/auth/login', { body: JSON.stringify(payload) });
                saveUser(result.user);
                redirectAfterAuth(result.user);
            } catch (error) {
                showError(login, error.message, error.data && error.data.errors);
            } finally {
                setBusy(login, false);
            }
        });
    }
})();
