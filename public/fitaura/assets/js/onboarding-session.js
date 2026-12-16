/* Persist first-run onboarding through the authenticated Laravel session. */
(function () {
    'use strict';

    var DASHBOARD = '/fitaura/pages/app/dashboard.html';

    function cookie(name) {
        var prefix = name + '=';
        var entry = document.cookie.split('; ').find(function (part) { return part.indexOf(prefix) === 0; });
        return entry ? decodeURIComponent(entry.slice(prefix.length)) : '';
    }

    async function csrf() {
        await fetch('/sanctum/csrf-cookie', { credentials: 'same-origin' });
        return cookie('XSRF-TOKEN');
    }

    async function send(url, body) {
        var token = await csrf();
        var response = await fetch(url, {
            method: 'PUT',
            credentials: 'same-origin',
            headers: {
                'Accept': 'application/json',
                'Content-Type': 'application/json',
                'X-XSRF-TOKEN': token
            },
            body: JSON.stringify(body)
        });
        var data = await response.json().catch(function () { return {}; });
        if (!response.ok) throw new Error(data.message || 'We could not save your preferences. Please try again.');
        return data;
    }

    function readArray(key) {
        try {
            var value = JSON.parse(localStorage.getItem(key));
            return Array.isArray(value) ? value : [];
        } catch (e) { return []; }
    }

    window.FitauraOnboarding = {
        async requireUser() {
            try {
                var response = await fetch('/api/auth/me', {
                    credentials: 'same-origin',
                    headers: { 'Accept': 'application/json' }
                });
                if (!response.ok) {
                    window.location.replace('/login');
                    return null;
                }
                var data = await response.json();
                if (data.user.onboarding_completed_at) {
                    window.location.replace(DASHBOARD);
                    return null;
                }
                return data.user;
            } catch (e) {
                window.location.replace('/login');
                return null;
            }
        },

        async finish(location) {
            var data = await send('/api/auth/onboarding', {
                preferred_styles: readArray('fitaura:styles'),
                preferred_occasions: readArray('fitaura:occasions'),
                city: location.city,
                country: location.country,
                latitude: location.latitude,
                longitude: location.longitude
            });
            try { localStorage.setItem('fitaura:onboarded', 'true'); } catch (e) { }
            window.location.assign(DASHBOARD);
            return data;
        },

        async skip() {
            await send('/api/auth/onboarding', { skip: true });
            try { localStorage.setItem('fitaura:onboarded', 'true'); } catch (e) { }
            window.location.assign(DASHBOARD);
        },

        showError(error) {
            var target = document.getElementById('onboarding-error');
            if (!target) {
                target = document.createElement('p');
                target.id = 'onboarding-error';
                target.setAttribute('role', 'alert');
                target.style.cssText = 'margin:1rem 0;color:#9b3f32';
                var actions = document.querySelector('.onboarding__actions');
                if (actions) actions.parentNode.insertBefore(target, actions);
            }
            target.textContent = error.message;
            target.hidden = false;
        }
    };

    document.querySelectorAll('[data-skip]').forEach(function (link) {
        link.addEventListener('click', async function (event) {
            event.preventDefault();
            link.setAttribute('aria-disabled', 'true');
            try { await window.FitauraOnboarding.skip(); }
            catch (error) {
                link.removeAttribute('aria-disabled');
                window.FitauraOnboarding.showError(error);
            }
        });
    });

    window.FitauraOnboarding.requireUser();
})();
