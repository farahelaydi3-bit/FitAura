/* =====================================================
   FITAURA: weekly planner
   - builds the current week (Monday to Sunday) from today's date
   - plans are saved per date in localStorage
   - empty days open a picker to choose a look
   - a suggestion bar points at the next unplanned day
   Weather and the looks library are sample data.
   ===================================================== */
(function () {
    'use strict';

    var PLAN_KEY = 'fitaura:plan';

    function $(id) { return document.getElementById(id); }

    function read(key) {
        try { return localStorage.getItem(key); } catch (e) { return null; }
    }

    /* ---------- Sidebar user ---------- */
    (function () {
        var name = read('fitaura:name') || 'Maya Reed';
        $('user-name').textContent = name;
        $('user-avatar').textContent = name.split(' ').map(function (p) { return p.charAt(0); }).join('').slice(0, 2).toUpperCase();
    })();

    /* ---------- Sample data ---------- */
    var LOOKS = {
        quiet: { title: 'Quiet confidence', tag: 'Work', img: 'images/look-quiet-confidence.jpg' },
        relaxed: { title: 'Relaxed layers', tag: 'Everyday', img: 'images/look-relaxed-layers.jpg' },
        city: { title: 'City layers', tag: 'Everyday', img: 'images/look-city-layers.jpg' },
        soft: { title: 'Soft structure', tag: 'Smart casual', img: 'images/outfit-1.jpg' },
        evening: { title: 'Evening polish', tag: 'Evenings out', img: 'images/look-evening-polish.jpg' }
    };

    // Looks saved from the outfit generator
    (window.FitauraWardrobe ? window.FitauraWardrobe.savedLooks() : []).forEach(function (look) {
        LOOKS[look.id] = { title: look.title, tag: look.tag, img: look.img };
    });

    var liveForecast = null;

    var DAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    var DAY_LONG = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    var COUNT_WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'];

    /* ---------- Dates ---------- */
    function startOfDay(d) {
        return new Date(d.getFullYear(), d.getMonth(), d.getDate());
    }

    function mondayOf(d) {
        var day = (d.getDay() + 6) % 7; // Monday = 0
        var m = startOfDay(d);
        m.setDate(m.getDate() - day);
        return m;
    }

    function addDays(d, n) {
        var x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
        return x;
    }

    function iso(d) {
        var m = String(d.getMonth() + 1).padStart(2, '0');
        var day = String(d.getDate()).padStart(2, '0');
        return d.getFullYear() + '-' + m + '-' + day;
    }

    var today = startOfDay(new Date());
    var weekStart = mondayOf(today);

    /* ---------- Plan storage ---------- */
    function loadPlan() {
        try {
            var saved = JSON.parse(localStorage.getItem(PLAN_KEY));
            if (saved && typeof saved === 'object') return saved;
        } catch (e) { }

        // First visit: seed this week with a few looks (Mon, Tue, Thu, Sat)
        var seeded = {};
        var mon = mondayOf(today);
        seeded[iso(addDays(mon, 0))] = 'quiet';
        seeded[iso(addDays(mon, 1))] = 'relaxed';
        seeded[iso(addDays(mon, 3))] = 'city';
        seeded[iso(addDays(mon, 5))] = 'relaxed';
        return seeded;
    }

    function savePlan() {
        try { localStorage.setItem(PLAN_KEY, JSON.stringify(plan)); } catch (e) { }
    }

    var plan = loadPlan();

    /* ---------- Elements ---------- */
    var weatherEl = $('week-weather');
    var daysEl = $('week-days');
    var labelEl = $('week-label');
    var subEl = $('week-sub');
    var suggestEl = $('suggest');
    var suggestText = $('suggest-text');
    var suggestBtn = $('suggest-btn');
    var picker = $('picker');
    var pickerList = $('picker-list');
    var pickerDay = $('picker-day');
    var pickerRemove = $('picker-remove');

    var pickingDate = null; // ISO date being edited

    /* ---------- Helpers ---------- */
    function el(tag, className, text) {
        var node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined) node.textContent = text;
        return node;
    }

    function icon(id) {
        var wrap = document.createElement('span');
        wrap.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#' + id + '"/></svg>';
        return wrap.firstChild;
    }

    function photo(src, label, cls) {
        var frame = el('span', 'photo ' + cls);
        frame.setAttribute('data-label', label);
        var img = document.createElement('img');
        img.alt = '';
        img.addEventListener('error', function () { img.remove(); });
        img.src = src;
        frame.appendChild(img);
        return frame;
    }

    function weekLabel() {
        var end = addDays(weekStart, 6);
        if (weekStart.getMonth() === end.getMonth()) {
            return weekStart.getDate() + '\u2013' + end.getDate() + ' ' + MONTHS[end.getMonth()];
        }
        return weekStart.getDate() + ' ' + MONTHS[weekStart.getMonth()] + '\u2013' + end.getDate() + ' ' + MONTHS[end.getMonth()];
    }

    /* ---------- Rendering ---------- */
    function render() {
        weatherEl.innerHTML = '';
        daysEl.innerHTML = '';
        labelEl.textContent = weekLabel();

        var planned = 0;
        var nextEmpty = null; // first unplanned day today or later in this week

        for (var i = 0; i < 7; i++) {
            var date = addDays(weekStart, i);
            var key = iso(date);
            var isToday = date.getTime() === today.getTime();
            var lookId = plan[key];
            var look = lookId && LOOKS[lookId];

            // Weather strip
            var wx = el('div', 'wx');
            var forecastDay = liveForecast && liveForecast.daily.find(function (dayInfo) { return dayInfo.date === key; });
            wx.appendChild(el('span', '', DAY_SHORT[i]));
            wx.appendChild(el('span', 'wx__temp', forecastDay ? Math.round(forecastDay.temperature_max) + '°' : '—'));
            weatherEl.appendChild(wx);

            // Day column
            var day = el('div', 'day' + (isToday ? ' is-today' : ''));

            var top = el('div', 'day__top');
            top.appendChild(el('span', 'day__name', DAY_SHORT[i]));
            var dateBox = el('span', 'day__date');
            dateBox.appendChild(el('span', 'day__num', String(date.getDate())));
            if (isToday) dateBox.appendChild(el('span', 'day__today', 'Today'));
            top.appendChild(dateBox);
            day.appendChild(top);

            if (look) {
                planned++;
                var btn = el('button', 'look');
                btn.type = 'button';
                btn.setAttribute('data-date', key);
                btn.setAttribute('aria-label', DAY_LONG[i] + ': ' + look.title + '. Change look');
                btn.appendChild(photo(look.img, look.img, 'look__photo'));
                btn.appendChild(el('span', 'look__title', look.title));
                btn.appendChild(el('span', 'look__tag', look.tag));
                day.appendChild(btn);
            } else {
                var slot = el('button', 'slot');
                slot.type = 'button';
                slot.setAttribute('data-date', key);
                slot.setAttribute('aria-label', 'Plan a look for ' + DAY_LONG[i]);
                var plus = el('span', 'slot__plus');
                plus.appendChild(icon('icon-plus'));
                slot.appendChild(plus);
                slot.appendChild(el('span', 'slot__title', 'Plan a look'));
                slot.appendChild(el('span', 'slot__sub', 'No outfit yet'));
                day.appendChild(slot);

                if (!nextEmpty && date.getTime() >= today.getTime()) {
                    nextEmpty = { date: key, index: i };
                }
            }

            daysEl.appendChild(day);
        }

        // Subtitle
        if (planned === 7) {
            subEl.textContent = 'Every day is planned. Enjoy the week.';
        } else {
            subEl.textContent = COUNT_WORDS[planned] + (planned === 1 ? ' look' : ' looks') + ' ready. Add the rest whenever you\u2019re ready.';
        }

        // Suggestion bar
        if (nextEmpty) {
            var name = DAY_LONG[nextEmpty.index];
            suggestText.textContent = name + ' is unplanned, with dinner in your calendar. Your silk shirt could work well.';
            suggestBtn.textContent = 'Plan ' + name;
            suggestBtn.setAttribute('data-date', nextEmpty.date);
            suggestEl.hidden = false;
        } else {
            suggestEl.hidden = true;
        }
    }

    /* ---------- Picker ---------- */
    function openPicker(dateKey) {
        pickingDate = dateKey;

        var parts = dateKey.split('-');
        var date = new Date(+parts[0], +parts[1] - 1, +parts[2]);
        var dayIndex = (date.getDay() + 6) % 7;
        pickerDay.textContent = DAY_LONG[dayIndex] + ' ' + date.getDate() + ' ' + MONTHS[date.getMonth()];

        pickerList.innerHTML = '';
        Object.keys(LOOKS).forEach(function (id) {
            var look = LOOKS[id];
            var li = document.createElement('li');
            var btn = el('button', 'pick');
            btn.type = 'button';
            btn.setAttribute('data-look', id);
            btn.appendChild(photo(look.img, look.title, 'pick__photo'));
            var text = el('span', '');
            text.appendChild(el('span', 'pick__title', look.title));
            text.appendChild(el('span', 'pick__tag', look.tag));
            btn.appendChild(text);
            li.appendChild(btn);
            pickerList.appendChild(li);
        });

        pickerRemove.hidden = !plan[dateKey];

        if (typeof picker.showModal === 'function') picker.showModal();
        else picker.setAttribute('open', '');
    }

    function closePicker() {
        if (typeof picker.close === 'function') picker.close();
        else picker.removeAttribute('open');
        pickingDate = null;
    }

    /* ---------- Events ---------- */
    daysEl.addEventListener('click', function (e) {
        var target = e.target.closest('[data-date]');
        if (target) openPicker(target.getAttribute('data-date'));
    });

    suggestBtn.addEventListener('click', function () {
        openPicker(suggestBtn.getAttribute('data-date'));
    });

    pickerList.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-look]');
        if (!btn || !pickingDate) return;
        plan[pickingDate] = btn.getAttribute('data-look');
        savePlan();
        closePicker();
        render();
    });

    pickerRemove.addEventListener('click', function () {
        if (!pickingDate) return;
        delete plan[pickingDate];
        savePlan();
        closePicker();
        render();
    });

    $('picker-close').addEventListener('click', closePicker);

    // Click on the backdrop closes the dialog
    picker.addEventListener('click', function (e) {
        if (e.target === picker) closePicker();
    });

    $('prev-week').addEventListener('click', function () {
        weekStart = addDays(weekStart, -7);
        render();
    });

    $('next-week').addEventListener('click', function () {
        weekStart = addDays(weekStart, 7);
        render();
    });

    /* ---------- Init ---------- */
    render();

    if (window.FitauraWeather) {
        window.FitauraWeather.forecast().then(function (data) {
            liveForecast = data;
            render();
        }).catch(function () { /* Keep the planner usable if the forecast is unavailable. */ });
    }
})();
