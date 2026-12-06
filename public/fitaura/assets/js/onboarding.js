/* =====================================================
    FITAURA: onboarding step 1
    - restores saved styles
    - enables Continue only when at least one style is chosen
    - saves the choice and moves to step 2
    ===================================================== */
document.addEventListener('DOMContentLoaded', function () {
    'use strict';

    var STORAGE_KEY = 'fitaura:styles';
    var NEXT_PAGE = 'onboarding-2.html'; // change to your step 2 page

    var inputs = document.querySelectorAll('input[name="style"]');
    var continueBtn = document.getElementById('continue-btn');

    // Safety check if elements exist on the page
    if (!continueBtn || inputs.length === 0) return;

    function load() {
        try {
            var saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
            return Array.isArray(saved) ? saved : [];
        } catch (e) {
            return [];
        }
    }

    function save(values) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(values));
        } catch (e) { /* storage unavailable, continue anyway */ }
    }

    function selected() {
        return Array.prototype.filter
            .call(inputs, function (input) { return input.checked; })
            .map(function (input) { return input.value; });
    }

    function update() {
        var values = selected();
        continueBtn.disabled = values.length === 0;
        save(values);
    }

    // Restore previous choices
    var saved = load();
    inputs.forEach(function (input) {
        input.checked = saved.indexOf(input.value) !== -1;
        input.addEventListener('change', update);
    });
    continueBtn.disabled = selected().length === 0;

    continueBtn.addEventListener('click', function () {
        var chosenValues = selected();
        if (chosenValues.length === 0) return;

        save(chosenValues);
        window.location.href = NEXT_PAGE;
    });
});