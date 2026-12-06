/* =====================================================
   FITAURA: theme (light / dark / system)
   Load in the <head> of every page, before the stylesheets,
   so the right theme is set before anything paints.
   The choice is saved in localStorage as "fitaura:theme".
   ===================================================== */
(function () {
    'use strict';

    function migrateLegacyStorage() {
        var oldPrefix = 'fitora:';
        var newPrefix = 'fitaura:';
        try {
            var oldKeys = [];
            for (var i = 0; i < localStorage.length; i++) {
                var key = localStorage.key(i);
                if (key && key.indexOf(oldPrefix) === 0) oldKeys.push(key);
            }
            oldKeys.forEach(function (oldKey) {
                var newKey = newPrefix + oldKey.substring(oldPrefix.length);
                if (localStorage.getItem(newKey) === null) {
                    localStorage.setItem(newKey, localStorage.getItem(oldKey));
                }
            });
        } catch (e) { }
    }

    migrateLegacyStorage();
    var KEY = 'fitaura:theme';
    var root = document.documentElement;
    var query = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

    function stored() {
        try {
            var value = localStorage.getItem(KEY);
            return value === 'light' || value === 'dark' ? value : 'system';
        } catch (e) {
            return 'system';
        }
    }

    function apply() {
        var mode = stored();
        var dark = mode === 'dark' || (mode === 'system' && query && query.matches);
        root.setAttribute('data-theme', dark ? 'dark' : 'light');
    }

    apply();

    // Follow the device setting while "System" is chosen
    if (query) {
        if (query.addEventListener) query.addEventListener('change', apply);
        else if (query.addListener) query.addListener(apply);
    }

    // Keep other open tabs in sync
    window.addEventListener('storage', function (e) {
        if (e.key === KEY) apply();
    });

    window.FitauraTheme = {
        get: stored,
        set: function (mode) {
            try { localStorage.setItem(KEY, mode); } catch (e) { }
            apply();
        }
    };
})();
