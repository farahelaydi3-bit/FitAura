/* FITAURA account settings backed by Laravel and Sanctum. */
(function () {
    'use strict';

    var $ = function (id) { return document.getElementById(id); };
    var user = null;
    var selectedLocation = null;
    var countrySelect = $('country');
    var defaultNotifications = { daily: true, weather: true, planning: false, news: false };

    window.FitauraWeather.populateCountrySelect(countrySelect);

    function cookie(name) {
        var prefix = name + '=';
        var entry = document.cookie.split('; ').find(function (part) { return part.indexOf(prefix) === 0; });
        return entry ? decodeURIComponent(entry.slice(prefix.length)) : '';
    }

    async function api(url, options) {
        options = options || {};
        var method = options.method || 'GET';
        var headers = { 'Accept': 'application/json' };
        var request = { method: method, credentials: 'same-origin', headers: headers };

        if (options.formData) {
            request.body = options.formData;
        } else if (options.body !== undefined) {
            headers['Content-Type'] = 'application/json';
            request.body = JSON.stringify(options.body);
        }

        if (method !== 'GET' && method !== 'HEAD') {
            await fetch('/sanctum/csrf-cookie', { credentials: 'same-origin' });
            var xsrf = cookie('XSRF-TOKEN');
            if (xsrf) headers['X-XSRF-TOKEN'] = xsrf;
        }

        var response = await fetch(url, request);
        var data = await response.json().catch(function () { return {}; });
        if (!response.ok) {
            var error = new Error(data.message || 'We could not save your changes. Please try again.');
            error.status = response.status;
            error.data = data;
            throw error;
        }
        return data;
    }

    function initials(name) {
        var parts = (name || '').trim().split(/\s+/).filter(Boolean);
        return parts.length ? (parts[0].charAt(0) + (parts.length > 1 ? parts[parts.length - 1].charAt(0) : '')).toUpperCase() : '?';
    }

    function syncLocal(userData) {
        var city = [userData.city, userData.country].filter(Boolean).join(', ');
        try {
            localStorage.setItem('fitaura:name', userData.name || '');
            localStorage.setItem('fitaura:email', userData.email || '');
            localStorage.setItem('fitaura:styles', JSON.stringify(userData.preferred_styles || []));
            localStorage.setItem('fitaura:occasions', JSON.stringify(userData.preferred_occasions || []));
            if (city) localStorage.setItem('fitaura:city', city);
            else localStorage.removeItem('fitaura:city');
            localStorage.setItem('fitaura:units', userData.temperature_unit || 'C');
            localStorage.setItem('fitaura:theme', userData.appearance_theme || 'system');
            localStorage.setItem('fitaura:notifications', JSON.stringify(userData.notification_preferences || defaultNotifications));
        } catch (e) { }
    }

    function renderUser(userData) {
        user = userData;
        var nameParts = (user.name || '').trim().split(/\s+/).filter(Boolean);
        $('first-name').value = nameParts.shift() || '';
        $('last-name').value = nameParts.join(' ');
        $('email').value = user.email || '';
        $('avatar-initials').textContent = initials(user.name);
        $('user-name').textContent = user.name || '';
        $('user-avatar').textContent = initials(user.name);
        if (user.avatar_url) {
            $('avatar').style.backgroundImage = 'url("' + user.avatar_url + '")';
            $('avatar').classList.add('has-photo');
        } else {
            $('avatar').style.backgroundImage = '';
            $('avatar').classList.remove('has-photo');
        }

        fillChecks('style', user.preferred_styles || []);
        fillChecks('occasion', user.preferred_occasions || []);

        var theme = user.appearance_theme || 'system';
        var themeRadio = document.querySelector('input[name="theme"][value="' + theme + '"]');
        if (themeRadio) themeRadio.checked = true;
        if (window.FitauraTheme) window.FitauraTheme.set(theme);

        selectedLocation = window.FitauraWeather.getCountry(user.country);
        countrySelect.value = selectedLocation ? selectedLocation.code : '';
        var unit = document.querySelector('input[name="units"][value="' + (user.temperature_unit || 'C') + '"]');
        if (unit) unit.checked = true;

        var notifications = Object.assign({}, defaultNotifications, user.notification_preferences || {});
        document.querySelectorAll('#form-notifications input[type="checkbox"]').forEach(function (input) {
            input.checked = Boolean(notifications[input.name]);
        });
        syncLocal(user);
    }

    function fillChecks(name, values) {
        document.querySelectorAll('input[name="' + name + '"]').forEach(function (input) {
            input.checked = values.indexOf(input.value) !== -1;
        });
    }

    function readChecks(name) {
        return Array.prototype.filter.call(document.querySelectorAll('input[name="' + name + '"]'), function (input) {
            return input.checked;
        }).map(function (input) { return input.value; });
    }

    function flashSaved(form, message) {
        var status = form.querySelector('.saved');
        if (!status) return;
        status.textContent = message || 'Changes saved.';
        clearTimeout(status._timer);
        status._timer = setTimeout(function () { status.textContent = ''; }, 3000);
    }

    function showError(form, error) {
        var status = form.querySelector('.saved');
        if (status) {
            status.textContent = error.message;
            status.style.color = 'var(--error)';
            clearTimeout(status._timer);
            status._timer = setTimeout(function () {
                status.textContent = '';
                status.style.color = '';
            }, 5000);
        } else {
            window.alert(error.message);
        }
    }

    var menuItems = document.querySelectorAll('.menu__item[data-panel]');
    var panels = document.querySelectorAll('.panel');

    function showPanel(name) {
        var found = false;
        panels.forEach(function (panel) {
            var active = panel.id === 'panel-' + name;
            panel.hidden = !active;
            if (active) found = true;
        });
        if (!found) { showPanel('profile'); return; }
        menuItems.forEach(function (button) {
            var active = button.getAttribute('data-panel') === name;
            button.classList.toggle('is-active', active);
            if (active) button.setAttribute('aria-current', 'true');
            else button.removeAttribute('aria-current');
        });
    }

    menuItems.forEach(function (button) {
        button.addEventListener('click', function () {
            var name = button.getAttribute('data-panel');
            showPanel(name);
            try { history.replaceState(null, '', '#' + name); } catch (e) { }
        });
    });

    var ready = api('/api/user/profile').then(function (result) {
        renderUser(result.user);
    }).catch(function (error) {
        if (error.status === 401 || error.status === 403) {
            window.location.replace('/login?next=..%2Fapp%2Fsettings.html');
            return;
        }
        window.alert(error.message);
    });

    $('first-name').addEventListener('input', function () {
        $('avatar-initials').textContent = initials(this.value + ' ' + $('last-name').value);
    });
    $('last-name').addEventListener('input', function () {
        $('avatar-initials').textContent = initials($('first-name').value + ' ' + this.value);
    });

    var photoInput = $('photo-input');
    var photoHint = $('photo-hint');
    $('photo-btn').addEventListener('click', function () { photoInput.click(); });
    photoInput.addEventListener('change', async function () {
        var file = photoInput.files && photoInput.files[0];
        if (!file) return;
        if (['image/jpeg', 'image/png'].indexOf(file.type) === -1 || file.size > 5 * 1024 * 1024) {
            photoHint.textContent = file.size > 5 * 1024 * 1024 ? 'That file is over 5MB. Please choose a smaller one.' : 'Please choose a JPG or PNG image.';
            photoHint.classList.add('is-error');
            photoInput.value = '';
            return;
        }
        photoHint.textContent = 'Uploading photo…';
        photoHint.classList.remove('is-error');
        try {
            await ready;
            var body = new FormData();
            body.append('photo', file);
            var result = await api('/api/user/profile/photo', { method: 'POST', formData: body });
            renderUser(result.user);
            photoHint.textContent = 'JPG or PNG, up to 5MB.';
            flashSaved($('form-profile'), 'Photo saved.');
        } catch (error) {
            photoHint.textContent = error.message;
            photoHint.classList.add('is-error');
        } finally {
            photoInput.value = '';
        }
    });

    $('form-profile').addEventListener('submit', async function (event) {
        event.preventDefault();
        await ready;
        var first = $('first-name').value.trim();
        var last = $('last-name').value.trim();
        var emailInput = $('email');
        var email = emailInput.value.trim();
        var validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
        emailInput.setAttribute('aria-invalid', String(!validEmail));
        $('email-error').hidden = validEmail;
        if (!first) { $('first-name').focus(); return; }
        if (!validEmail) { emailInput.focus(); return; }
        try {
            var result = await api('/api/user/profile', {
                method: 'PUT', body: { name: (first + ' ' + last).trim(), email: email }
            });
            renderUser(result.user);
            flashSaved(this);
        } catch (error) { showError(this, error); }
    });

    $('form-style').addEventListener('submit', async function (event) {
        event.preventDefault();
        await ready;
        try {
            var result = await api('/api/user/preferences', {
                method: 'PUT', body: {
                    preferred_styles: readChecks('style'),
                    preferred_occasions: readChecks('occasion')
                }
            });
            renderUser(result.user);
            flashSaved(this);
        } catch (error) { showError(this, error); }
    });

    var themeStatus = $('theme-status');
    document.querySelectorAll('input[name="theme"]').forEach(function (input) {
        input.addEventListener('change', async function () {
            await ready;
            var previous = user.appearance_theme || 'system';
            if (window.FitauraTheme) window.FitauraTheme.set(input.value);
            try {
                var result = await api('/api/user/appearance', { method: 'PUT', body: { appearance_theme: input.value } });
                renderUser(result.user);
                themeStatus.textContent = 'Theme saved.';
            } catch (error) {
                var rollback = document.querySelector('input[name="theme"][value="' + previous + '"]');
                if (rollback) rollback.checked = true;
                if (window.FitauraTheme) window.FitauraTheme.set(previous);
                themeStatus.textContent = error.message;
            }
            clearTimeout(themeStatus._timer);
            themeStatus._timer = setTimeout(function () { themeStatus.textContent = ''; }, 3500);
        });
    });

    $('form-location').addEventListener('submit', async function (event) {
        event.preventDefault();
        await ready;
        if (!selectedLocation) {
            countrySelect.focus();
            $('city-hint').textContent = 'Select an Arab country to view its temperature.';
            return;
        }
        var unit = document.querySelector('input[name="units"]:checked');
        try {
            var result = await api('/api/user/location', {
                method: 'PUT', body: {
                    city: selectedLocation.city, country: selectedLocation.country,
                    latitude: selectedLocation.latitude, longitude: selectedLocation.longitude,
                    temperature_unit: unit ? unit.value : 'C'
                }
            });
            renderUser(result.user);
            flashSaved(this);
        } catch (error) { showError(this, error); }
    });

    countrySelect.addEventListener('change', async function () {
        selectedLocation = window.FitauraWeather.getCountry(countrySelect.value);
        if (!selectedLocation) return;
        await ready;
        $('city-hint').style.color = '';
        $('city-hint').textContent = 'Saving country and loading ' + selectedLocation.city + '…';
        var unit = document.querySelector('input[name="units"]:checked');
        try {
            var saved = await api('/api/user/location', {
                method: 'PUT', body: {
                    city: selectedLocation.city, country: selectedLocation.country,
                    latitude: selectedLocation.latitude, longitude: selectedLocation.longitude,
                    temperature_unit: unit ? unit.value : 'C'
                }
            });
            renderUser(saved.user);
            flashSaved($('form-location'), 'Country saved.');
            var forecast = await window.FitauraWeather.forecast(selectedLocation, unit ? unit.value : 'C');
            $('city-hint').textContent = selectedLocation.city + ' · ' + Math.round(forecast.current.temperature) + '°' + forecast.temperature_unit;
        } catch (error) {
            $('city-hint').textContent = error.message;
            $('city-hint').style.color = 'var(--error)';
        }
    });

    $('form-notifications').addEventListener('submit', async function (event) {
        event.preventDefault();
        await ready;
        var preferences = {};
        this.querySelectorAll('input[type="checkbox"]').forEach(function (input) {
            preferences[input.name] = input.checked;
        });
        try {
            var result = await api('/api/user/notifications', {
                method: 'PUT', body: { notification_preferences: preferences }
            });
            renderUser(result.user);
            flashSaved(this);
        } catch (error) { showError(this, error); }
    });

    $('export-btn').addEventListener('click', async function () {
        try {
            await ready;
            var data = await api('/api/user/export');
            var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
            var url = URL.createObjectURL(blob);
            var link = document.createElement('a');
            link.href = url;
            link.download = 'fitaura-account-data.json';
            document.body.appendChild(link);
            link.click();
            link.remove();
            setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
        } catch (error) { window.alert(error.message); }
    });

    $('delete-btn').addEventListener('click', async function () {
        if (!window.confirm('Permanently delete your FITAURA account and its wardrobe data? This cannot be undone.')) return;
        var password = window.prompt('Enter your password to confirm account deletion:');
        if (password === null) return;
        try {
            await api('/api/user/account', { method: 'DELETE', body: { current_password: password } });
            window.location.assign('/fitaura/index.html');
        } catch (error) { window.alert(error.message); }
    });

    $('sign-out').addEventListener('click', async function () {
        try {
            await api('/api/auth/logout', { method: 'POST', body: {} });
            window.location.assign('/fitaura/index.html');
        } catch (error) { window.alert(error.message); }
    });

    var start = (window.location.hash || '').replace('#', '') || 'profile';
    showPanel(start);
})();
