/* FITAURA: onboarding step 3 (Arabic country and forecast) */
(function () {
    'use strict';

    var STORAGE_KEY = 'fitaura:city';
    var DONE_KEY = 'fitaura:onboarded';
    var countrySelect = document.getElementById('country');
    var finishBtn = document.getElementById('finish-btn');
    var selectedLocation = null;
    var formIsSaving = false;

    window.FitauraWeather.populateCountrySelect(countrySelect);

    countrySelect.addEventListener('change', async function () {
        selectedLocation = window.FitauraWeather.getCountry(countrySelect.value);
        finishBtn.disabled = !selectedLocation;
        if (!selectedLocation) return;

        document.getElementById('weather-note').textContent = 'Loading…';
        try {
            var forecast = await window.FitauraWeather.forecast(selectedLocation);
            document.getElementById('weather-temp').textContent = Math.round(forecast.current.temperature) + '°' + forecast.temperature_unit;
            document.getElementById('weather-note').textContent = selectedLocation.city;
        } catch (error) {
            document.getElementById('weather-note').textContent = error.message;
        }
    });

    finishBtn.disabled = true;
    finishBtn.addEventListener('click', async function () {
        if (!selectedLocation || formIsSaving) { countrySelect.focus(); return; }
        try {
            localStorage.setItem(STORAGE_KEY, [selectedLocation.city, selectedLocation.country].join(', '));
        } catch (e) { }

        formIsSaving = true;
        finishBtn.disabled = true;
        try {
            await window.FitauraOnboarding.finish(selectedLocation);
            try { localStorage.setItem(DONE_KEY, 'true'); } catch (e) { }
        } catch (error) {
            formIsSaving = false;
            finishBtn.disabled = false;
            window.FitauraOnboarding.showError(error);
        }
    });
})();
