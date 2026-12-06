/* FITAURA: onboarding step 2 (occasions) */
(function () {
    'use strict';

    var STORAGE_KEY = 'fitaura:occasions';
    var NEXT_PAGE = 'onboarding-3.html';

    var inputs = document.querySelectorAll('input[name="occasion"]');
    var continueBtn = document.getElementById('continue-btn');

    function load() {
        try {
            var saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
            return Array.isArray(saved) ? saved : [];
        } catch (e) { return []; }
    }

    function save(values) {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(values)); } catch (e) { }
    }

    function selected() {
        return Array.prototype.filter
            .call(inputs, function (i) { return i.checked; })
            .map(function (i) { return i.value; });
    }

    function update() {
        var values = selected();
        continueBtn.disabled = values.length === 0;
        save(values);
    }

    var saved = load();
    inputs.forEach(function (input) {
        input.checked = saved.indexOf(input.value) !== -1;
        input.addEventListener('change', update);
    });
    continueBtn.disabled = selected().length === 0;

    continueBtn.addEventListener('click', function () {
        if (selected().length === 0) return;
        save(selected());
        window.location.href = NEXT_PAGE;
    });
})();