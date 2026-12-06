(function () {
    'use strict';

    var app = document.getElementById('admin-app');
    var loading = document.getElementById('admin-loading');

    if (!app || !app.hasAttribute('data-requires-admin')) return;

    function goToLogin() {
        window.location.replace('/admin/login');
    }

    function csrfToken() {
        var match = document.cookie.match(/XSRF-TOKEN=([^;]+)/);
        return match ? decodeURIComponent(match[1]) : '';
    }

    var adminTheme = 'system';
    function applyAdminTheme() {
        var systemDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
        var dark = adminTheme === 'dark' || (adminTheme === 'system' && systemDark);
        document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    }
    if (window.matchMedia) {
        window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () {
            if (adminTheme === 'system') applyAdminTheme();
        });
    }

    fetch('/api/admin/me', {
        credentials: 'same-origin',
        headers: { 'Accept': 'application/json' }
    })
        .then(function (response) {
            if (!response.ok) throw new Error('Admin session is not valid.');
            return response.json();
        })
        .then(function (data) {
            var name = data.admin.name;
            adminTheme = data.admin.appearance_theme || 'system';
            applyAdminTheme();
            var nameTarget = document.getElementById('admin-name');
            var initialsTarget = document.getElementById('admin-initials');
            var greetingTarget = document.getElementById('admin-greeting');

            if (nameTarget) nameTarget.textContent = name;
            if (initialsTarget) initialsTarget.textContent = name.split(/\s+/).map(function (part) { return part.charAt(0); }).join('').slice(0, 2).toUpperCase();
            if (greetingTarget) greetingTarget.textContent = name.split(/\s+/)[0];

            if (loading) loading.hidden = true;
            app.hidden = false;

            return fetch('/api/admin/dashboard/stats', {
                credentials: 'same-origin',
                headers: { 'Accept': 'application/json' }
            });
        })
        .then(function (response) {
            if (!response.ok) throw new Error('Could not load dashboard statistics.');
            return response.json();
        })
        .then(function (stats) {
            var statTargets = {
                users_count: 'users-count',
                subscriptions_count: 'subscribers-count',
                clothing_items_count: 'clothing-items-count',
                outfits_count: 'outfits-count',
                planned_outfits_count: 'planned-outfits-count',
                categories_count: 'categories-count',
                published_boards_count: 'published-boards-count',
                active_campaigns_count: 'active-campaigns-count',
                active_merchants_count: 'active-merchants-count',
                active_plans_count: 'active-plans-count'
            };

            Object.keys(statTargets).forEach(function (key) {
                var target = document.getElementById(statTargets[key]);
                if (target && Object.prototype.hasOwnProperty.call(stats, key)) {
                    target.textContent = stats[key];
                }
            });

            renderRecentUsers(stats.recent_users || []);
            renderRecentSubscriptions(stats.recent_subscriptions || []);
            renderSubscriptionCoverage(stats.users_count, stats.subscriptions_count);
            renderCampaignStatuses(stats.campaign_status_counts || {});
            loadAdminMap();
        })
        .catch(function (error) {
        if (app.hidden) {
            goToLogin();
            return;
        }

        var errorTarget = document.getElementById('stats-error');
        if (errorTarget) {
            errorTarget.textContent = error.message;
            errorTarget.hidden = false;
        }
        });

    function renderRecentUsers(users) {
        var list = document.getElementById('recent-users-list');
        if (!list) return;

        list.replaceChildren();
        if (users.length === 0) {
            appendEmptyMessage(list, 'No users registered yet.');
            return;
        }

        users.forEach(function (user) {
            var item = document.createElement('li');
            var details = document.createElement('span');
            var name = document.createElement('strong');
            var email = document.createElement('small');

            name.textContent = user.name;
            email.textContent = user.email;
            details.append(name, email);
            item.append(details, createDate(user.created_at));
            list.append(item);
        });
    }

    function renderRecentSubscriptions(subscriptions) {
        var list = document.getElementById('recent-subscriptions-list');
        if (!list) return;

        list.replaceChildren();
        if (subscriptions.length === 0) {
            appendEmptyMessage(list, 'No subscriptions yet.');
            return;
        }

        subscriptions.forEach(function (subscription) {
            var item = document.createElement('li');
            var details = document.createElement('span');
            var userName = document.createElement('strong');
            var planStatus = document.createElement('small');

            userName.textContent = subscription.user ? subscription.user.name : 'Deleted user';
            planStatus.textContent = (subscription.plan ? subscription.plan.name : 'Deleted plan') + ' · ' + subscription.status;
            details.append(userName, planStatus);
            item.append(details, createDate(subscription.started_at));
            list.append(item);
        });
    }

    function renderSubscriptionCoverage(usersCount, subscribersCount) {
        var chart = document.getElementById('subscription-coverage-chart');
        if (!chart) return;

        var total = Math.max(Number(usersCount) || 0, 0);
        var subscribers = Math.min(Math.max(Number(subscribersCount) || 0, 0), total);
        var notSubscribed = total - subscribers;
        var percentage = total > 0 ? Math.round((subscribers / total) * 100) : 0;

        chart.style.background = 'conic-gradient(var(--terracotta-action) 0 ' + percentage + '%, var(--linen) ' + percentage + '% 100%)';
        chart.setAttribute('aria-label', subscribers + ' of ' + total + ' users have an active subscription');
        document.getElementById('subscription-coverage-percent').textContent = percentage + '%';
        document.getElementById('coverage-subscribers-count').textContent = subscribers;
        document.getElementById('coverage-non-subscribers-count').textContent = notSubscribed;
        document.getElementById('coverage-total-users-count').textContent = total;
    }

    function renderCampaignStatuses(statusCounts) {
        var chart = document.getElementById('campaign-status-chart');
        if (!chart) return;

        var statuses = [
            { key: 'draft', label: 'Draft' },
            { key: 'active', label: 'Active' },
            { key: 'paused', label: 'Paused' },
            { key: 'completed', label: 'Completed' }
        ];
        var maximum = Math.max.apply(null, statuses.map(function (status) {
            return Math.max(Number(statusCounts[status.key]) || 0, 0);
        }).concat([1]));

        chart.replaceChildren();
        statuses.forEach(function (status) {
            var count = Math.max(Number(statusCounts[status.key]) || 0, 0);
            chart.append(createMetricBar(status.label, count, maximum, status.key));
        });
    }

    function createMetricBar(label, value, maximum, type) {
        var row = document.createElement('div');
        var heading = document.createElement('div');
        var name = document.createElement('span');
        var count = document.createElement('strong');
        var track = document.createElement('div');
        var bar = document.createElement('div');

        row.className = 'admin-mini-bars__row';
        heading.className = 'admin-mini-bars__heading';
        name.textContent = label;
        count.textContent = value;
        heading.append(name, count);
        track.className = 'admin-mini-bars__track';
        bar.className = 'admin-mini-bars__bar admin-mini-bars__bar--' + type;
        bar.style.width = ((value / maximum) * 100) + '%';
        track.append(bar);
        row.append(heading, track);
        return row;
    }

    function loadAdminMap() {
        if (!document.getElementById('admin-map')) return;

        fetch('/api/admin/dashboard/map', {
            credentials: 'same-origin',
            headers: { 'Accept': 'application/json' }
        })
            .then(function (response) {
                if (!response.ok) throw new Error('Could not load map locations.');
                return response.json();
            })
            .then(renderAdminMap)
            .catch(function () {
                showMapMessage('Map locations could not be loaded.');
            });
    }

    function renderAdminMap(data) {
        var markers = document.getElementById('admin-map-markers');
        var popup = document.getElementById('admin-map-popup');
        if (!markers) return;
        markers.replaceChildren();
        initMapZoom();
        var markerCount = 0;
        var markerSlots = Object.create(null);

        function addMarker(type, latitude, longitude, title, details, value) {
            latitude = Number(latitude); longitude = Number(longitude);
            // Longitude follows the artwork bounds; latitude is inset to match the map illustration.
            if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || longitude < -20 || longitude > 60 || latitude < 0 || latitude > 40) return;
            var marker = document.createElement('button');
            marker.type = 'button';
            marker.className = 'arab-map-marker arab-map-marker--' + type;
            var coordinateKey = latitude.toFixed(3) + ',' + longitude.toFixed(3);
            var slot = markerSlots[coordinateKey] || 0;
            markerSlots[coordinateKey] = slot + 1;
            var offsetX = 0;
            var offsetY = 0;
            if (slot > 0) {
                var angle = (-Math.PI / 2) + ((slot - 1) * (Math.PI / 3));
                offsetX = Math.round(Math.cos(angle) * 38);
                offsetY = Math.round(Math.sin(angle) * 38);
            }
            marker.style.left = 'calc(' + (((longitude + 20) / 80) * 100) + '% + ' + offsetX + 'px)';
            marker.style.top = 'calc(' + (15 + (((37 - latitude) / 37) * 79)) + '% + ' + offsetY + 'px)';
            marker.setAttribute('aria-label', title + ': ' + details.join(', '));
            marker.title = title;
            if (type === 'users') {
                var count = document.createElement('span'); count.className = 'arab-map-marker__count'; count.textContent = value; marker.append(count);
            } else {
                marker.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10l1.5-6h15L21 10M4 10v10h16V10M9 20v-6h6v6M3 10a3 3 0 006 0 3 3 0 006 0 3 3 0 006 0"/></svg>';
            }
            marker.addEventListener('click', function (event) {
                event.stopPropagation(); if (!popup) return;
                popup.replaceChildren(); var heading = document.createElement('strong'); heading.textContent = title; popup.append(heading);
                details.forEach(function (line) { var detail = document.createElement('span'); detail.textContent = line; popup.append(detail); });
                popup.style.left = marker.style.left; popup.style.top = marker.style.top; popup.hidden = false;
            });
            markers.append(marker); markerCount++;
        }
        (data.users_by_city || []).forEach(function (location) {
            var count = Math.max(Math.floor(Number(location.users_count) || 0), 0);
            var place = [location.city || 'Unknown city', location.country].filter(Boolean).join(', ');
            addMarker('users', location.latitude, location.longitude, place, [count + (count === 1 ? ' user' : ' users')], count);
        });
        (data.merchants || []).forEach(function (merchant) {
            var place = [merchant.city, merchant.country].filter(Boolean).join(', ');
            addMarker('merchant', merchant.latitude, merchant.longitude, merchant.name, [place || 'Location saved', (Number(merchant.active_campaigns_count) || 0) + ' active campaigns']);
        });
        if (popup) {
            document.addEventListener('click', function () { popup.hidden = true; });
            document.addEventListener('keydown', function (event) { if (event.key === 'Escape') popup.hidden = true; });
        }
        showMapMessage(markerCount === 0 ? 'No locations in Arab countries yet. Add a country and coordinates to users or merchants.' : 'Showing ' + markerCount + ' mapped locations across the Arab world.');
    }

    function initMapZoom() {
        var viewport = document.getElementById('arab-map-viewport');
        var controls = document.querySelector('.arab-map-controls');
        if (!viewport || !controls || controls.dataset.ready === 'true') return;
        controls.dataset.ready = 'true';
        var zoom = 1;
        controls.addEventListener('click', function (event) {
            var button = event.target.closest('[data-map-zoom]');
            if (!button) return;
            zoom = Math.min(2.5, Math.max(1, zoom + (button.dataset.mapZoom === 'in' ? 0.25 : -0.25)));
            viewport.style.transform = 'scale(' + zoom + ')';
            controls.querySelector('[data-map-zoom="out"]').disabled = zoom === 1;
            controls.querySelector('[data-map-zoom="in"]').disabled = zoom === 2.5;
        });
        controls.querySelector('[data-map-zoom="out"]').disabled = true;
    }

    function showMapMessage(message) {
        var target = document.getElementById('admin-map-message');
        if (!target) return;

        target.textContent = message;
        target.hidden = message === '';
    }

    function appendEmptyMessage(list, text) {
        var item = document.createElement('li');
        item.textContent = text;
        list.append(item);
    }

    function createDate(value) {
        var date = document.createElement('time');
        date.dateTime = value;
        date.textContent = new Date(value).toLocaleDateString();
        return date;
    }

    var logout = document.getElementById('admin-logout');
    if (logout) {
        logout.addEventListener('click', function () {
            logout.disabled = true;
            fetch('/api/admin/logout', {
                method: 'POST',
                credentials: 'same-origin',
                headers: {
                    'Accept': 'application/json',
                    'X-XSRF-TOKEN': csrfToken()
                }
            }).finally(goToLogin);
        });
    }
})();
