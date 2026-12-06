<!doctype html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="description" content="Administrator sign in for FITAURA.">
    <title>Admin sign in | FITAURA</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="{{ asset('assets/css/admin.css') }}">
</head>
<body class="admin-login-page">
    <main class="admin-login">
        <a class="logo admin-login__brand" href="{{ url('/') }}" aria-label="FITAURA home">
            <span class="logo__word">FITAURA</span><span class="logo__tag">Admin studio</span>
        </a>
        <section class="admin-login__card" aria-labelledby="login-title">
            <span class="eyebrow">PRIVATE WORKSPACE</span>
            <h1 id="login-title">Welcome <em class="accent">back.</em></h1>
            <p class="admin-login__intro">Sign in to manage campaigns, public boards, and brand partners.</p>
            <p class="admin-login__alert" id="login-message" role="alert" hidden></p>
            <form class="admin-login__form" method="POST" id="admin-login-form" action="/api/admin/login">
                <label for="email">Work email</label>
                <input id="email" name="email" type="email" autocomplete="username" placeholder="you@example.com" required autofocus>
                <div class="admin-login__password-label"><label for="password">Password</label></div>
                <div class="admin-login__password-wrap">
                    <input id="password" name="password" type="password" autocomplete="current-password" placeholder="Enter your password" required>
                    
                </div>
                <button class="btn btn--primary btn--block admin-login__submit" type="submit">Sign in <span aria-hidden="true">→</span></button>
            </form>
            <a class="admin-login__back" href="{{ url('/') }}">← Back to FITAURA</a>
        </section>
        <p class="admin-login__foot">FITAURA · ADMIN STUDIO</p>
    </main>
    <script src="{{ asset('assets/js/admin-login.js') }}"></script>
</body>
</html>
