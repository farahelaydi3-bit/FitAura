/* FITAURA: onboarding step 3 (city) */
(function () {
    'use strict';

    var STORAGE_KEY = 'fitaura:city';
    var DONE_KEY = 'fitaura:onboarded';
    var NEXT_PAGE = '../app/dashboard.html'; // change to your wardrobe page

    var cityInput = document.getElementById('city');
    var finishBtn = document.getElementById('finish-btn');

    // Restore a previously saved city (otherwise keep the default in the HTML)
    try {
        var saved = localStorage.getItem(STORAGE_KEY);
        if (saved) cityInput.value = saved;
    } catch (e) { }

    function update() {
        finishBtn.disabled = cityInput.value.trim() === '';
    }

    cityInput.addEventListener('input', update);
    update();

    // Hook for a weather API: call it here when the city changes and update
    // #weather-temp and #weather-note with the result.

    finishBtn.addEventListener('click', function () {
        var city = cityInput.value.trim();
        if (!city) { cityInput.focus(); return; }
        try {
            localStorage.setItem(STORAGE_KEY, city);
            localStorage.setItem(DONE_KEY, 'true');
        } catch (e) { }
        window.location.href = NEXT_PAGE;
    });
})();