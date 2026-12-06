<aside class="admin-sidebar">
    <a class="logo" href="{{ route('admin.dashboard') }}">
        <span class="logo__word">FITAURA</span><span class="logo__tag">Admin studio</span>
    </a>
    <span class="admin-sidebar__label">WORKSPACE</span>
    <nav class="admin-nav" aria-label="Admin navigation">
        <a class="{{ request()->routeIs('admin.dashboard') ? 'is-active' : '' }}" href="{{ route('admin.dashboard') }}">Overview</a>
        <a class="{{ request()->routeIs('admin.campaigns') ? 'is-active' : '' }}" href="{{ route('admin.campaigns') }}">Ad campaigns</a>
        <a class="{{ request()->routeIs('admin.boards') ? 'is-active' : '' }}" href="{{ route('admin.boards') }}">Public boards</a>
        <a class="{{ request()->routeIs('admin.merchants') ? 'is-active' : '' }}" href="{{ route('admin.merchants') }}">Brand partners</a>
        <a class="{{ request()->routeIs('admin.plans') ? 'is-active' : '' }}" href="{{ route('admin.plans') }}">Plans</a>
        <a class="{{ request()->routeIs('admin.categories') ? 'is-active' : '' }}" href="{{ route('admin.categories') }}">Categories</a>
    </nav>
    <div class="admin-sidebar__bottom">
        <a href="{{ url('/') }}">Back to FITAURA ↗</a>
        <button type="button" id="admin-logout" class="admin-logout__button">Sign out ↗</button>
        <span class="admin-user"><i id="admin-initials">FA</i><span><strong id="admin-name">Admin</strong><small>Administrator</small></span><a class="admin-user__settings {{ request()->routeIs('admin.profile') ? 'is-active' : '' }}" href="{{ route('admin.profile') }}" aria-label="Admin profile and settings" title="Profile settings"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5v.2a2 2 0 1 1-4 0V19a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3.8a2 2 0 1 1 0-4H4a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3 1.7 1.7 0 0 0 1-1.5v-.2a2 2 0 1 1 4 0v.2a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8 1.7 1.7 0 0 0 1.5 1h.2a2 2 0 1 1 0 4H21a1.7 1.7 0 0 0-1.5 1 1.7 1.7 0 0 0-.1 1.8Z"/></svg></a></span>
    </div>
</aside>
