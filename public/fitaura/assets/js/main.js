/* Shared front-end navigation for the FITAURA prototype. */
(function () {
    'use strict';
    var toggle = document.querySelector('.navbar__toggle');
    var menu = document.getElementById('site-menu');
    if (!toggle || !menu) return;
    toggle.addEventListener('click', function () {
        var open = menu.classList.toggle('is-open');
        toggle.setAttribute('aria-expanded', String(open));
    });
    menu.querySelectorAll('a').forEach(function (link) {
        link.addEventListener('click', function () {
            menu.classList.remove('is-open');
            toggle.setAttribute('aria-expanded', 'false');
        });
    });
})();
