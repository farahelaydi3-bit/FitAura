(function () {
    'use strict';

    var form = document.getElementById('admin-login-form');
    var message = document.getElementById('login-message');

    if (!form) return;

    function csrfToken() {
        var match = document.cookie.match(/XSRF-TOKEN=([^;]+)/);
        return match ? decodeURIComponent(match[1]) : '';
    }

    form.addEventListener('submit', async function (event) {
        event.preventDefault();
        message.hidden = true;

        var submit = form.querySelector('[type="submit"]');
        submit.disabled = true;
        submit.textContent = 'Signing in…';

        try {
            await fetch('/sanctum/csrf-cookie', {
                credentials: 'same-origin',
                headers: { 'Accept': 'application/json' }
            });

            var response = await fetch(form.action, {
                method: 'POST',
                credentials: 'same-origin',
                headers: {
                    'Accept': 'application/json',
                    'Content-Type': 'application/json',
                    'X-XSRF-TOKEN': csrfToken()
                },
                body: JSON.stringify({
                    email: form.elements.email.value,
                    password: form.elements.password.value
                })
            });
            var result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || 'Could not sign in. Check your email and password.');
            }

            window.location.assign('/admin/dashboard');
        } catch (error) {
            message.textContent = error.message || 'Could not connect to the server.';
            message.hidden = false;
            submit.disabled = false;
            submit.innerHTML = 'Sign in <span aria-hidden="true">→</span>';
        }
    });
})();
