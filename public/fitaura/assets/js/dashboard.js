/* =====================================================
   FITAURA: dashboard
   - date, greeting and city from the user's data
   - "New idea" cycles through outfit suggestions
   - heart button saves / unsaves the look
   ===================================================== */
(function () {
    'use strict';

    var DEFAULT_NAME = 'Maya Reed';
    var DEFAULT_CITY = 'London';

    function $(id) { return document.getElementById(id); }

    function read(key) {
        try { return localStorage.getItem(key); } catch (e) { return null; }
    }

    /* ---------- Greeting, date, city ---------- */
    var now = new Date();
    var hour = now.getHours();
    var greeting = hour < 12 ? 'Good morning,' : hour < 18 ? 'Good afternoon,' : 'Good evening,';

    var fullName = read('fitaura:name') || DEFAULT_NAME;
    var firstName = fullName.split(' ')[0];
    var initials = fullName.split(' ').map(function (p) { return p.charAt(0); }).join('').slice(0, 2).toUpperCase();

    var savedCity = read('fitaura:city');
    var city = savedCity ? savedCity.split(',')[0].trim() : DEFAULT_CITY;

    var weekday = now.toLocaleDateString('en-GB', { weekday: 'long' });
    var month = now.toLocaleDateString('en-GB', { month: 'long' });

    $('today-date').textContent = weekday + ', ' + now.getDate() + ' ' + month;
    $('greeting-text').textContent = greeting;
    $('greeting-name').textContent = firstName + '.';
    $('greeting-city').textContent = city;
    $('weather-city').textContent = savedCity ? city : '—';
    $('user-name').textContent = fullName;
    $('user-avatar').textContent = initials;

    if (window.FitauraWeather) {
        window.FitauraWeather.forecast().then(function (forecast) {
            $('weather-temp').textContent = Math.round(forecast.current.temperature) + '°' + forecast.temperature_unit;
            var country = window.FitauraWeather.getCountry(forecast.location.country);
            var weatherCity = country ? country.city : (forecast.location.city || city);
            var weatherCountry = country ? country.country : forecast.location.country;
            $('weather-city').textContent = [weatherCity, weatherCountry].filter(Boolean).join(', ') || city;
            $('greeting-city').textContent = weatherCity;
        }).catch(function (error) {
            $('weather-temp').textContent = '—';
        });
    }

    /* ---------- Outfit suggestions ---------- */
    var ITEMS = {
        shirt: { name: 'Ivory silk shirt', img: 'images/item-ivory-shirt.jpg' },
        denim: { name: 'Straight-leg denim', img: 'images/item-straight-leg-denim.jpg' },
        boots: { name: 'Camel ankle boots', img: 'images/item-camel-boots.jpg' },
        cardigan: { name: 'Soft grey cardigan', img: 'images/item-grey-cardigan.jpg' }
    };

    var OUTFITS = [
        {
            tag: 'Smart casual · Rain ready',
            title: 'Soft structure for a rainy Thursday',
            text: 'Your chocolate wool coat adds polish while the fine-knit layer keeps this comfortable through changing temperatures.',
            image: 'images/outfit-1.jpg',
            items: ['shirt', 'denim', 'boots']
        },
        {
            tag: 'Relaxed · Everyday',
            title: 'Easy layers for a grey afternoon',
            text: 'Soft knitwear over straight-leg denim keeps things comfortable, with ankle boots ready for wet pavements.',
            image: 'images/outfit-2.jpg',
            items: ['cardigan', 'denim', 'boots']
        },
        {
            tag: 'Polished · Work ready',
            title: 'Quiet polish for a full day',
            text: 'A crisp ivory shirt under a soft cardigan reads put-together without feeling stiff, and holds up in the drizzle.',
            image: 'images/outfit-3.jpg',
            items: ['shirt', 'cardigan', 'boots']
        }
    ];

    var current = 0;
    var photo = $('outfit-photo');
    var saveBtn = $('save-btn');
    var newBtn = $('new-idea-btn');

    function setPhoto(src) {
        var old = photo.querySelector('img');
        if (old) old.remove();

        var img = document.createElement('img');
        img.alt = '';
        img.addEventListener('error', function () { img.remove(); });
        img.src = src;
        photo.insertBefore(img, photo.firstChild);
        photo.setAttribute('data-label', src);
    }

    function renderItems(keys) {
        var list = $('outfit-items');
        list.innerHTML = '';
        keys.forEach(function (key) {
            var item = ITEMS[key];

            var li = document.createElement('li');
            li.className = 'mini';

            var frame = document.createElement('span');
            frame.className = 'photo mini__photo';
            frame.setAttribute('data-label', item.name);

            var img = document.createElement('img');
            img.alt = '';
            img.addEventListener('error', function () { img.remove(); });
            img.src = item.img;
            frame.appendChild(img);

            var name = document.createElement('span');
            name.className = 'mini__name';
            name.textContent = item.name;

            li.appendChild(frame);
            li.appendChild(name);
            list.appendChild(li);
        });
    }

    function renderOutfit(index) {
        var outfit = OUTFITS[index];
        $('outfit-tag').textContent = outfit.tag;
        $('outfit-title').textContent = outfit.title;
        $('outfit-text').textContent = outfit.text;
        setPhoto(outfit.image);
        renderItems(outfit.items);

        // A new look starts unsaved
        saveBtn.setAttribute('aria-pressed', 'false');
    }

    newBtn.addEventListener('click', function () {
        current = (current + 1) % OUTFITS.length;
        renderOutfit(current);

        newBtn.classList.remove('is-spinning');
        void newBtn.offsetWidth; // restart the animation
        newBtn.classList.add('is-spinning');
    });

    saveBtn.addEventListener('click', function () {
        var pressed = saveBtn.getAttribute('aria-pressed') === 'true';
        saveBtn.setAttribute('aria-pressed', String(!pressed));
        saveBtn.setAttribute('aria-label', pressed ? 'Save this look' : 'Remove from saved looks');
    });
})();
