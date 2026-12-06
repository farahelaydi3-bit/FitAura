(function () {
    'use strict';
    var form = document.getElementById('admin-profile-form');
    if (!form) return;

    var nameInput = document.getElementById('profile-name');
    var emailInput = document.getElementById('profile-email');
    var currentPassword = document.getElementById('profile-current-password');
    var password = document.getElementById('profile-password');
    var confirmation = document.getElementById('profile-password-confirmation');
    var message = document.getElementById('profile-form-message');
    var pageMessage = document.getElementById('profile-page-message');
    var savedMessage = document.getElementById('profile-saved');
    var submit = document.getElementById('profile-submit');
    var menuItems = document.querySelectorAll('[data-profile-panel]');
    var panels = document.querySelectorAll('.profile-panel');

    function csrfToken() {
        var cookie = document.cookie.split('; ').find(function (part) { return part.indexOf('XSRF-TOKEN=') === 0; });
        return cookie ? decodeURIComponent(cookie.substring(11)) : '';
    }

    function api(options) {
        options = options || {};
        options.credentials = 'same-origin';
        options.headers = Object.assign({ Accept: 'application/json', 'Content-Type': 'application/json', 'X-XSRF-TOKEN': csrfToken() }, options.headers || {});
        return fetch('/api/admin/profile', options).then(function (response) {
            return response.json().catch(function () { return {}; }).then(function (data) {
                if (!response.ok) {
                    var firstError = data.errors ? Object.values(data.errors).flat()[0] : null;
                    throw new Error(firstError || data.message || 'The request could not be completed.');
                }
                return data;
            });
        });
    }

    function initialsFor(name) {
        return name.trim().split(/\s+/).filter(Boolean).map(function (part) { return part.charAt(0); }).join('').slice(0, 2).toUpperCase() || 'A';
    }

    function showName(name) {
        document.getElementById('profile-display-name').textContent = name;
        document.getElementById('profile-initials').textContent = initialsFor(name);
        var sidebarName = document.getElementById('admin-name');
        var sidebarInitials = document.getElementById('admin-initials');
        if (sidebarName) sidebarName.textContent = name;
        if (sidebarInitials) sidebarInitials.textContent = initialsFor(name);
    }

    function setTheme(theme) {
        var dark = theme === 'dark' || (theme === 'system' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
        document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    }

    function setRadio(name, value, fallback) {
        var selected = value || fallback;
        var radio = form.querySelector('input[name="' + name + '"][value="' + selected + '"]');
        if (radio) radio.checked = true;
    }

    function applyAdmin(data) {
        var admin = data.admin;
        nameInput.value = admin.name || '';
        emailInput.value = admin.email || '';
        showName(admin.name || 'Administrator');
        setRadio('appearance_theme', admin.appearance_theme, 'system');
        setTheme(admin.appearance_theme || 'system');
        document.getElementById('profile-admin-id').textContent = admin.id;
        document.getElementById('profile-created-at').textContent = admin.created_at ? new Date(admin.created_at).toLocaleDateString() : '—';
    }

    function showPanel(name) {
        var active = false;
        panels.forEach(function (panel) {
            var shown = panel.id === 'panel-' + name;
            panel.hidden = !shown;
            if (shown) active = true;
        });
        if (!active) return showPanel('profile');
        menuItems.forEach(function (button) {
            var selected = button.getAttribute('data-profile-panel') === name;
            button.classList.toggle('is-active', selected);
            if (selected) button.setAttribute('aria-current', 'true');
            else button.removeAttribute('aria-current');
        });
    }

    menuItems.forEach(function (button) {
        button.addEventListener('click', function () {
            var name = button.getAttribute('data-profile-panel');
            showPanel(name);
            history.replaceState(null, '', '#' + name);
        });
    });

    form.querySelectorAll('input[name="appearance_theme"]').forEach(function (radio) {
        radio.addEventListener('change', function () { setTheme(radio.value); });
    });

    api({ method: 'GET' }).then(applyAdmin).catch(function (error) {
        pageMessage.textContent = error.message;
        pageMessage.hidden = false;
    });

    form.addEventListener('submit', function (event) {
        event.preventDefault();
        message.hidden = true;
        pageMessage.hidden = true;
        savedMessage.textContent = '';

        var payload = {
            name: nameInput.value.trim(),
            email: emailInput.value.trim(),
            appearance_theme: form.querySelector('input[name="appearance_theme"]:checked').value
        };

        if (password.value) {
            payload.current_password = currentPassword.value;
            payload.password = password.value;
            payload.password_confirmation = confirmation.value;
        }

        submit.disabled = true;
        api({ method: 'PUT', body: JSON.stringify(payload) }).then(function (data) {
            applyAdmin(data);
            currentPassword.value = '';
            password.value = '';
            confirmation.value = '';
            setTheme(data.admin.appearance_theme || 'system');
            savedMessage.textContent = data.message || 'Changes saved.';
            pageMessage.className = 'category-page-message category-page-message--success';
            pageMessage.textContent = data.message || 'Changes saved.';
            pageMessage.hidden = false;
        }).catch(function (error) {
            message.textContent = error.message;
            message.hidden = false;
        }).finally(function () { submit.disabled = false; });
    });

    showPanel((window.location.hash || '').slice(1) || 'profile');
})();
