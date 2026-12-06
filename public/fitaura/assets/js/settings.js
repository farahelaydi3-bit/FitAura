/* =====================================================
   FITAURA: settings
   - section menu (Profile, Style, Location, Notifications, Account)
   - every form saves to localStorage and updates the sidebar user
   - data keys match the onboarding and dashboard pages
   ===================================================== */
(function () {
    'use strict';

    var KEYS = {
        name: 'fitaura:name',
        email: 'fitaura:email',
        city: 'fitaura:city',
        units: 'fitaura:units',
        styles: 'fitaura:styles',
        occasions: 'fitaura:occasions',
        notifications: 'fitaura:notifications'
    };

    var SIGN_OUT_PAGE = 'index.html';
    var MAX_PHOTO = 5 * 1024 * 1024;

    function $(id) { return document.getElementById(id); }

    function get(key) {
        try { return localStorage.getItem(key); } catch (e) { return null; }
    }

    function set(key, value) {
        try { localStorage.setItem(key, value); } catch (e) { }
    }

    function getJSON(key, fallback) {
        try {
            var v = JSON.parse(localStorage.getItem(key));
            return v === null || v === undefined ? fallback : v;
        } catch (e) { return fallback; }
    }

    function initials(first, last) {
        return ((first || '').charAt(0) + (last || '').charAt(0)).toUpperCase() || '?';
    }

    /* ---------- Sidebar user ---------- */
    function renderSidebarUser(full) {
        $('user-name').textContent = full;
        var parts = full.trim().split(/\s+/);
        $('user-avatar').textContent = initials(parts[0], parts.length > 1 ? parts[parts.length - 1] : '');
    }

    /* ---------- Menu / panels ---------- */
    var menuItems = document.querySelectorAll('.menu__item[data-panel]');
    var panels = document.querySelectorAll('.panel');

    function showPanel(name) {
        var found = false;
        panels.forEach(function (p) {
            var on = p.id === 'panel-' + name;
            p.hidden = !on;
            if (on) found = true;
        });
        if (!found) { showPanel('profile'); return; }

        menuItems.forEach(function (b) {
            var on = b.getAttribute('data-panel') === name;
            b.classList.toggle('is-active', on);
            if (on) b.setAttribute('aria-current', 'true');
            else b.removeAttribute('aria-current');
        });
    }

    menuItems.forEach(function (btn) {
        btn.addEventListener('click', function () {
            var name = btn.getAttribute('data-panel');
            showPanel(name);
            try { history.replaceState(null, '', '#' + name); } catch (e) { }
        });
    });

    /* ---------- Saved message ---------- */
    function flashSaved(form) {
        var msg = form.querySelector('.saved');
        if (!msg) return;
        msg.textContent = 'Changes saved.';
        clearTimeout(msg._t);
        msg._t = setTimeout(function () { msg.textContent = ''; }, 2500);
    }

    /* ---------- Profile ---------- */
    var firstInput = $('first-name');
    var lastInput = $('last-name');
    var emailInput = $('email');
    var emailError = $('email-error');

    (function loadProfile() {
        var full = get(KEYS.name) || 'Maya Reed';
        var parts = full.trim().split(/\s+/);
        firstInput.value = parts[0] || '';
        lastInput.value = parts.slice(1).join(' ');
        emailInput.value = get(KEYS.email) || 'maya@example.com';
        $('avatar-initials').textContent = initials(parts[0], parts.length > 1 ? parts[parts.length - 1] : '');
        renderSidebarUser(full);
    })();

    function updateAvatarInitials() {
        $('avatar-initials').textContent = initials(firstInput.value.trim(), lastInput.value.trim());
    }
    firstInput.addEventListener('input', updateAvatarInitials);
    lastInput.addEventListener('input', updateAvatarInitials);

    // Photo preview (not stored; add an upload to your backend to keep it)
    var photoInput = $('photo-input');
    var photoHint = $('photo-hint');
    var avatar = $('avatar');

    $('photo-btn').addEventListener('click', function () { photoInput.click(); });

    photoInput.addEventListener('change', function () {
        var file = photoInput.files && photoInput.files[0];
        if (!file) return;

        if (['image/jpeg', 'image/png'].indexOf(file.type) === -1) {
            photoHint.textContent = 'Please choose a JPG or PNG image.';
            photoHint.classList.add('is-error');
            photoInput.value = '';
            return;
        }
        if (file.size > MAX_PHOTO) {
            photoHint.textContent = 'That file is over 5MB. Please choose a smaller one.';
            photoHint.classList.add('is-error');
            photoInput.value = '';
            return;
        }

        photoHint.textContent = 'JPG or PNG, up to 5MB.';
        photoHint.classList.remove('is-error');

        var reader = new FileReader();
        reader.onload = function () {
            avatar.style.backgroundImage = 'url("' + reader.result + '")';
            avatar.classList.add('has-photo');
        };
        reader.readAsDataURL(file);
    });

    $('form-profile').addEventListener('submit', function (e) {
        e.preventDefault();

        var first = firstInput.value.trim();
        var last = lastInput.value.trim();
        var email = emailInput.value.trim();
        var valid = true;

        if (!first) {
            firstInput.setAttribute('aria-invalid', 'true');
            firstInput.focus();
            valid = false;
        } else {
            firstInput.removeAttribute('aria-invalid');
        }

        var emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
        emailInput.setAttribute('aria-invalid', String(!emailOk));
        emailError.hidden = emailOk;
        if (!emailOk) {
            if (valid) emailInput.focus();
            valid = false;
        }

        if (!valid) return;

        var full = (first + ' ' + last).trim();
        set(KEYS.name, full);
        set(KEYS.email, email);
        renderSidebarUser(full);
        flashSaved(this);
    });

    /* ---------- Style preferences ---------- */
    function fillChecks(name, values) {
        document.querySelectorAll('input[name="' + name + '"]').forEach(function (input) {
            input.checked = values.indexOf(input.value) !== -1;
        });
    }

    function readChecks(name) {
        return Array.prototype.filter
            .call(document.querySelectorAll('input[name="' + name + '"]'), function (i) { return i.checked; })
            .map(function (i) { return i.value; });
    }

    fillChecks('style', getJSON(KEYS.styles, []));
    fillChecks('occasion', getJSON(KEYS.occasions, []));

    $('form-style').addEventListener('submit', function (e) {
        e.preventDefault();
        set(KEYS.styles, JSON.stringify(readChecks('style')));
        set(KEYS.occasions, JSON.stringify(readChecks('occasion')));
        flashSaved(this);
    });

    /* ---------- Appearance (applies immediately) ---------- */
    var themeStatus = $('theme-status');
    var currentTheme = window.FitauraTheme ? window.FitauraTheme.get() : 'system';
    var themeRadio = document.querySelector('input[name="theme"][value="' + currentTheme + '"]');
    if (themeRadio) themeRadio.checked = true;

    document.querySelectorAll('input[name="theme"]').forEach(function (input) {
        input.addEventListener('change', function () {
            if (window.FitauraTheme) window.FitauraTheme.set(input.value);
            var labels = { light: 'Light', dark: 'Dark', system: 'System' };
            themeStatus.textContent = labels[input.value] + ' theme applied.';
            clearTimeout(themeStatus._t);
            themeStatus._t = setTimeout(function () { themeStatus.textContent = ''; }, 2500);
        });
    });

    /* ---------- Location & weather ---------- */
    var cityInput = $('city');
    cityInput.value = get(KEYS.city) || 'London, United Kingdom';

    var units = get(KEYS.units) || 'C';
    var unitRadio = document.querySelector('input[name="units"][value="' + units + '"]');
    if (unitRadio) unitRadio.checked = true;

    $('form-location').addEventListener('submit', function (e) {
        e.preventDefault();

        var city = cityInput.value.trim();
        if (!city) {
            cityInput.setAttribute('aria-invalid', 'true');
            cityInput.focus();
            return;
        }
        cityInput.removeAttribute('aria-invalid');

        set(KEYS.city, city);
        var checked = document.querySelector('input[name="units"]:checked');
        set(KEYS.units, checked ? checked.value : 'C');
        flashSaved(this);
    });

    /* ---------- Notifications ---------- */
    var notifDefaults = { daily: true, weather: true, planning: false, news: false };
    var notif = getJSON(KEYS.notifications, notifDefaults);

    document.querySelectorAll('#form-notifications input[type="checkbox"]').forEach(function (input) {
        if (Object.prototype.hasOwnProperty.call(notif, input.name)) {
            input.checked = !!notif[input.name];
        }
    });

    $('form-notifications').addEventListener('submit', function (e) {
        e.preventDefault();
        var out = {};
        this.querySelectorAll('input[type="checkbox"]').forEach(function (input) {
            out[input.name] = input.checked;
        });
        set(KEYS.notifications, JSON.stringify(out));
        flashSaved(this);
    });

    /* ---------- Account ---------- */
    function allFitauraKeys() {
        var keys = [];
        try {
            for (var i = 0; i < localStorage.length; i++) {
                var k = localStorage.key(i);
                if (k && k.indexOf('fitaura:') === 0) keys.push(k);
            }
        } catch (e) { }
        return keys;
    }

    $('export-btn').addEventListener('click', function () {
        var data = {};
        allFitauraKeys().forEach(function (k) {
            var raw = get(k);
            try { data[k] = JSON.parse(raw); } catch (e) { data[k] = raw; }
        });

        var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = 'fitaura-data.json';
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
    });

    $('delete-btn').addEventListener('click', function () {
        var ok = window.confirm('Delete your account? This removes your preferences, plans and saved items from this browser and cannot be undone.');
        if (!ok) return;
        allFitauraKeys().forEach(function (k) {
            try { localStorage.removeItem(k); } catch (e) { }
        });
        window.location.href = SIGN_OUT_PAGE;
    });

    /* ---------- Sign out ---------- */
    $('sign-out').addEventListener('click', function () {
        window.location.href = SIGN_OUT_PAGE;
    });

    /* ---------- Init ---------- */
    var start = (window.location.hash || '').replace('#', '') || 'profile';
    showPanel(start);
})();