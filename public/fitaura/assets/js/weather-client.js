/* Shared authenticated weather API client for FITAURA pages. */
(function () {
    'use strict';

    var arabCountries = [
        { code: 'JO', country: 'Jordan', legacy: 'الأردن', city: 'Amman', legacyCity: 'عمّان', latitude: 31.9539, longitude: 35.9106 },
        { code: 'AE', country: 'United Arab Emirates', legacy: 'الإمارات العربية المتحدة', city: 'Abu Dhabi', legacyCity: 'أبو ظبي', latitude: 24.4539, longitude: 54.3773 },
        { code: 'BH', country: 'Bahrain', legacy: 'البحرين', city: 'Manama', legacyCity: 'المنامة', latitude: 26.2285, longitude: 50.5861 },
        { code: 'TN', country: 'Tunisia', legacy: 'تونس', city: 'Tunis', legacyCity: 'تونس', latitude: 36.8065, longitude: 10.1815 },
        { code: 'DZ', country: 'Algeria', legacy: 'الجزائر', city: 'Algiers', legacyCity: 'الجزائر', latitude: 36.7538, longitude: 3.0588 },
        { code: 'DJ', country: 'Djibouti', legacy: 'جيبوتي', city: 'Djibouti', legacyCity: 'جيبوتي', latitude: 11.5721, longitude: 43.1456 },
        { code: 'SA', country: 'Saudi Arabia', legacy: 'السعودية', city: 'Riyadh', legacyCity: 'الرياض', latitude: 24.7136, longitude: 46.6753 },
        { code: 'SD', country: 'Sudan', legacy: 'السودان', city: 'Khartoum', legacyCity: 'الخرطوم', latitude: 15.5007, longitude: 32.5599 },
        { code: 'SO', country: 'Somalia', legacy: 'الصومال', city: 'Mogadishu', legacyCity: 'مقديشو', latitude: 2.0469, longitude: 45.3182 },
        { code: 'IQ', country: 'Iraq', legacy: 'العراق', city: 'Baghdad', legacyCity: 'بغداد', latitude: 33.3152, longitude: 44.3661 },
        { code: 'OM', country: 'Oman', legacy: 'عُمان', city: 'Muscat', legacyCity: 'مسقط', latitude: 23.5880, longitude: 58.3829 },
        { code: 'PS', country: 'Palestine', legacy: 'فلسطين', city: 'Ramallah', legacyCity: 'رام الله', latitude: 31.9038, longitude: 35.2034 },
        { code: 'QA', country: 'Qatar', legacy: 'قطر', city: 'Doha', legacyCity: 'الدوحة', latitude: 25.2854, longitude: 51.5310 },
        { code: 'KM', country: 'Comoros', legacy: 'جزر القمر', city: 'Moroni', legacyCity: 'موروني', latitude: -11.7172, longitude: 43.2473 },
        { code: 'KW', country: 'Kuwait', legacy: 'الكويت', city: 'Kuwait City', legacyCity: 'مدينة الكويت', latitude: 29.3759, longitude: 47.9774 },
        { code: 'LB', country: 'Lebanon', legacy: 'لبنان', city: 'Beirut', legacyCity: 'بيروت', latitude: 33.8938, longitude: 35.5018 },
        { code: 'LY', country: 'Libya', legacy: 'ليبيا', city: 'Tripoli', legacyCity: 'طرابلس', latitude: 32.8872, longitude: 13.1913 },
        { code: 'EG', country: 'Egypt', legacy: 'مصر', city: 'Cairo', legacyCity: 'القاهرة', latitude: 30.0444, longitude: 31.2357 },
        { code: 'MA', country: 'Morocco', legacy: 'المغرب', city: 'Rabat', legacyCity: 'الرباط', latitude: 34.0209, longitude: -6.8416 },
        { code: 'MR', country: 'Mauritania', legacy: 'موريتانيا', city: 'Nouakchott', legacyCity: 'نواكشوط', latitude: 18.0735, longitude: -15.9582 },
        { code: 'YE', country: 'Yemen', legacy: 'اليمن', city: "Sana'a", legacyCity: 'صنعاء', latitude: 15.3694, longitude: 44.1910 },
        { code: 'SY', country: 'Syria', legacy: 'سوريا', city: 'Damascus', legacyCity: 'دمشق', latitude: 33.5138, longitude: 36.2765 }
    ];

    function getCountry(value) {
        return arabCountries.find(function (country) {
            return country.code === value || country.country === value || country.legacy === value;
        }) || null;
    }

    function populateCountrySelect(select) {
        var placeholder = document.createElement('option');
        placeholder.value = '';
        placeholder.textContent = 'Select an Arab country';
        select.appendChild(placeholder);
        arabCountries.forEach(function (country) {
            var option = document.createElement('option');
            option.value = country.code;
            option.textContent = country.country;
            select.appendChild(option);
        });
    }

    async function request(url) {
        var response = await fetch(url, { credentials: 'same-origin', headers: { Accept: 'application/json' } });
        var data = await response.json().catch(function () { return {}; });
        if (!response.ok) throw new Error(data.message || 'Unable to load weather data.');
        return data;
    }

    window.FitauraWeather = {
        countries: arabCountries,
        getCountry: getCountry,
        populateCountrySelect: populateCountrySelect,
        search: function (query) {
            return request('/api/weather/locations?q=' + encodeURIComponent(query));
        },
        forecast: function (location, unit) {
            var query = new URLSearchParams();
            if (location && location.latitude != null && location.longitude != null) {
                query.set('latitude', location.latitude);
                query.set('longitude', location.longitude);
            }
            if (unit) query.set('temperature_unit', unit);
            return request('/api/weather/forecast' + (query.toString() ? '?' + query.toString() : ''));
        },
        formatDate: function (value, options) {
            return new Intl.DateTimeFormat('en', options || { weekday: 'short' }).format(new Date(value + 'T12:00:00'));
        }
    };
})();
