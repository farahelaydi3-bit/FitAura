@extends('layouts.admin')
@section('title', 'Overview')
@section('content')
    <header class="admin-topbar">
        <div><span class="eyebrow">FITAURA · ADMIN</span><h1>Welcome, <em class="accent"><span id="admin-greeting">admin</span>.</em></h1><p>Your workspace overview.</p></div>
    </header>
    <section class="admin-stats" aria-label="Dashboard statistics">
        <article class="admin-stat">
            <span>Users</span>
            <strong id="users-count">—</strong>
            <small>Total registered users</small>
            <span id="stats-error" class="admin-stat__error" role="status" hidden></span>
        </article>
        <article class="admin-stat">
            <span>Subscribers</span>
            <strong id="subscribers-count">—</strong>
            <small>Total subscriber users</small>
        </article>
        <article class="admin-stat"><span>Categories</span><strong id="categories-count">—</strong><small>Clothing categories</small></article>
        <article class="admin-stat"><span>Published boards</span><strong id="published-boards-count">—</strong><small>Public looks available</small></article>
        <article class="admin-stat"><span>Active campaigns</span><strong id="active-campaigns-count">—</strong><small>Running ad campaigns</small></article>
        <article class="admin-stat"><span>Active merchants in Arab countries</span><strong id="active-merchants-count">—</strong><small>Partner stores</small></article>
        <article class="admin-stat"><span>Active plans</span><strong id="active-plans-count">—</strong><small>Available subscription plans</small></article>
    </section>

    <div class="admin-charts-grid">
        <section class="admin-panel admin-chart-panel" aria-labelledby="subscription-coverage-title">
            <div class="admin-panel__head">
                <div><span class="eyebrow">Memberships</span><h2 id="subscription-coverage-title">Subscription coverage</h2><p>Active subscribers compared with all registered users.</p></div>
            </div>
            <div class="admin-subscription-coverage">
                <div class="admin-donut" id="subscription-coverage-chart" role="img" aria-label="Subscription coverage chart">
                    <div class="admin-donut__center">
                        <strong id="subscription-coverage-percent">—</strong>
                        <small>Subscribed</small>
                    </div>
                </div>
                <div class="admin-coverage-legend" aria-live="polite">
                    <div><span><i class="admin-coverage-legend__active"></i>Active subscribers</span><strong id="coverage-subscribers-count">—</strong></div>
                    <div><span><i class="admin-coverage-legend__other"></i>Not subscribed</span><strong id="coverage-non-subscribers-count">—</strong></div>
                    <div><span>Total users</span><strong id="coverage-total-users-count">—</strong></div>
                </div>
            </div>
        </section>

        <section class="admin-panel admin-chart-panel" aria-labelledby="campaign-status-title">
            <div class="admin-panel__head">
                <div><span class="eyebrow">Advertising</span><h2 id="campaign-status-title">Ad campaign status</h2><p>See how your campaigns are distributed across each status.</p></div>
            </div>
            <div class="admin-mini-bars" id="campaign-status-chart" aria-live="polite">
                <p>Loading chart data…</p>
            </div>
        </section>
    </div>

    <section class="admin-panel admin-map-panel" aria-labelledby="admin-map-title">
        <div class="admin-panel__head">
            <div><span class="eyebrow">Audience and partners</span><h2 id="admin-map-title">Arab world audience map</h2><p>Explore user communities and active merchant locations across the Arab world.</p></div>
        </div>
        <div class="admin-map-legend" aria-label="Map legend">
            <span><i class="admin-map-legend__users"></i>Users by city across Arab countries</span>
            <span><i class="admin-map-legend__merchants"></i>Active merchants in Arab countries</span>
        </div>
        <div id="admin-map" class="arab-map" role="region" aria-label="Stylized map of the Arab world showing user communities and active merchants">
            <div class="arab-map__viewport" id="arab-map-viewport">
                <img class="arab-map__art" src="{{ asset('assets/images/arab-world-map.png') }}" alt="Stylized map of the Arab world with country borders">
                <div id="admin-map-markers" class="arab-map__markers"></div>
                <div id="admin-map-popup" class="arab-map-popup" hidden></div>
            </div>
            <div class="arab-map-controls" aria-label="Map zoom controls">
                <button type="button" data-map-zoom="in" aria-label="Zoom in" title="Zoom in">+</button>
                <button type="button" data-map-zoom="out" aria-label="Zoom out" title="Zoom out">−</button>
            </div>
        </div>
        <p id="admin-map-message" class="admin-map-message" role="status">Loading map locations…</p>
    </section>

@endsection

@push('scripts')
    <script src="{{ asset('assets/js/admin-categories.js') }}" defer></script>
@endpush