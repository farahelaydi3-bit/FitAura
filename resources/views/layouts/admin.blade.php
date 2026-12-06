<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="description" content="@yield('description', 'FITAURA admin workspace')">
    <title>@yield('title', 'Admin') · FITAURA</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="{{ asset('assets/css/admin.css') }}?v={{ filemtime(public_path('assets/css/admin.css')) }}">
    @stack('styles')
    @stack('head-scripts')
</head>
<body>
    <div id="admin-loading" class="admin-loading" role="status">Checking your admin access…</div>
    <div id="admin-app" class="admin-shell" data-requires-admin hidden>
        @include('admin.partials.sidebar')
        <main class="admin-main">
            @yield('content')
        </main>
    </div>
    <script src="{{ asset('assets/js/admin.js') }}?v={{ filemtime(public_path('assets/js/admin.js')) }}" defer></script>
    @stack('scripts')
</body>
</html>
