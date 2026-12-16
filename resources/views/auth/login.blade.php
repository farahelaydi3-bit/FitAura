<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="description" content="Log in to your FITAURA AI wardrobe.">
    <title>Welcome back | FITAURA</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link
        href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600&family=Inter:wght@400;500;600&display=swap"
        rel="stylesheet">

    <!-- Load order matters: variables > base > components > page -->
    <link rel="stylesheet" href="/fitaura/assets/css/variables.css">
    <link rel="stylesheet" href="/fitaura/assets/css/base.css">
    <link rel="stylesheet" href="/fitaura/assets/css/components.css">
    <link rel="stylesheet" href="/fitaura/assets/css/pages/auth.css">
</head>

<body>
    <main class="auth">

        <!-- Left: photo + brand + quote -->
        <section class="auth__visual" aria-label="FITAURA brand">
            <div class="photo auth__photo" data-label="Add assets/images/auth-img.jpg">
                <img src="/fitaura/assets/images/auth-img.jpg" alt="" onerror="this.remove()">
            </div>

            <a class="logo auth__brand" href="/fitaura/index.html" aria-label="FITAURA home">
                <span class="logo__word">FITAURA</span>
                <span class="logo__tag">AI Wardrobe</span>
            </a>

            <figure class="auth__quote">
                <blockquote>“Your whole wardrobe, one tap away.”</blockquote>
                <cite>The Fitaura Edit</cite>
            </figure>
        </section>

        <!-- Right: login form -->
        <section class="auth__panel">
            <a class="auth__back" href="/fitaura/index.html">
                <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
                    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M19 12H5M12 19l-7-7 7-7" />
                </svg>
                Back home
            </a>

            <div class="auth__form">
                <span class="eyebrow">Sign in to Fitaura</span>
                <h1>Welcome back.</h1>
                <p class="auth__sub">Pick up where you left off.</p>

            <form id="login-form" action="/api/auth/login" method="post" novalidate>

                    <div class="alert" id="form-alert" role="alert">These credentials do not match our records.</div>

                    <div class="field" id="f-email">
                        <label for="email">Email address</label>
                        <input id="email" name="email" type="email" maxlength="150" required placeholder="you@example.com"
                            autocomplete="email" autocapitalize="off" spellcheck="false">
                        <p class="error" aria-live="polite"></p>
                    </div>

                    <div class="field" id="f-password">
                        <div class="label-row">
                            <label for="password">Password</label>
                            <a href="#">Forgot password?</a>
                        </div>
                        <div class="input-wrap">
                            <input id="password" name="password" type="password" placeholder="Your password" required
                                autocomplete="current-password">
                            <button type="button" class="toggle-pw" aria-label="Show password">
                                <svg class="eye icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                                    stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z" />
                                    <circle cx="12" cy="12" r="3" />
                                </svg>
                                <svg class="eye-off icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                                    stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                                    <path
                                        d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                                    <path d="M1 1l22 22" />
                                </svg>
                            </button>
                        </div>
                        <p class="error" aria-live="polite"></p>
                    </div>

                    <!-- maps to users.remember_token -->
                    <label class="check" for="remember">
                        <input id="remember" name="remember" type="checkbox">
                        <span>Remember me on this device</span>
                    </label>

                    <button class="btn btn--primary btn--block auth__submit" type="submit">
                        Log in
                        <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
                            stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M5 12h14M12 5l7 7-7 7" />
                        </svg>
                    </button>
                </form>

                <div class="auth__or">or</div>


                <p class="auth__alt">New to FITAURA? <a href="/register">Create an account</a></p>
            </div>
        </section>

    </main>

    <script src="/fitaura/assets/js/auth.js"></script>
</body>

</html>
