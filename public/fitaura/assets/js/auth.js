/* Front-end-only account flow for the FITAURA prototype. */
(function () {
    'use strict';

    function setDemoSession(name, email) {
        try {
            if (name) localStorage.setItem('fitaura:name', name);
            if (email) localStorage.setItem('fitaura:email', email);
            localStorage.setItem('fitaura:session', 'demo');
        } catch (e) { }
    }

    function goAfterAuth() {
        var next = new URLSearchParams(window.location.search).get('next');
        if (next && /^(\.\.\/|\.\/)[a-zA-Z0-9_./-]+\.html$/.test(next)) {
            window.location.href = next;
            return;
        }
        var done = false;
        try { done = localStorage.getItem('fitaura:onboarded') === 'true'; } catch (e) { }
        window.location.href = done ? '../app/dashboard.html' : 'onboarding.html';
    }

    var login = document.getElementById('login-form');
    if (login) {
        login.addEventListener('submit', function (event) {
            event.preventDefault();
            var email = login.querySelector('[type="email"]');
            var password = login.querySelector('[type="password"]');
            if (!email.value.trim() || !password.value) { login.reportValidity(); return; }
            var name = '';
            try { name = localStorage.getItem('fitaura:name') || ''; } catch (e) { }
            if (!name) name = email.value.split('@')[0].replace(/[._-]+/g, ' ');
            setDemoSession(name, email.value.trim());
            goAfterAuth();
        });
    }

    var signup = document.getElementById('signup-form');
    if (signup) {
        signup.addEventListener('submit', function (event) {
            event.preventDefault();
            var name = signup.querySelector('[name="name"]');
            var email = signup.querySelector('[name="email"]');
            var password = signup.querySelector('[name="password"]');
            var confirm = signup.querySelector('[name="password_confirmation"]');
            var terms = signup.querySelector('[name="terms"]');
            if (!signup.checkValidity()) { signup.reportValidity(); return; }
            if (password.value !== confirm.value) { confirm.setCustomValidity('Passwords do not match.'); confirm.reportValidity(); confirm.setCustomValidity(''); return; }
            if (terms && !terms.checked) { terms.setCustomValidity('Please accept the terms to continue.'); terms.reportValidity(); terms.setCustomValidity(''); return; }
            setDemoSession(name.value.trim(), email.value.trim());
            try { localStorage.removeItem('fitaura:onboarded'); } catch (e) { }
            goAfterAuth();
        });
    }
})();
