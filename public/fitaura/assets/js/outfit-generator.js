/* =====================================================
   FITAURA: outfit generator (demo)
   Builds a look from the items in the closet using simple
   rules. To use a real model, replace buildLook() with a
   call to your backend.
   ===================================================== */
(function () {
    'use strict';

    var W = window.FitauraWardrobe;

    function $(id) { return document.getElementById(id); }

    function el(tag, className, text) {
        var node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined) node.textContent = text;
        return node;
    }

    function read(key) {
        try { return localStorage.getItem(key); } catch (e) { return null; }
    }

    async function loadUserItems() {
        var response = await fetch('/api/user/clothing-items', {
            credentials: 'same-origin',
            headers: { Accept: 'application/json' }
        });
        var data = await response.json().catch(function () { return {}; });
        if (!response.ok) {
            var error = new Error(data.message || 'Unable to load your closet.');
            error.status = response.status;
            throw error;
        }
        return data.items || [];
    }

    /* ---------- Sidebar user ---------- */
    (function () {
        var name = read('fitaura:name') || 'Maya Reed';
        $('user-name').textContent = name;
        var parts = name.trim().split(/\s+/);
        $('user-avatar').textContent = (parts[0].charAt(0) + (parts.length > 1 ? parts[parts.length - 1].charAt(0) : '')).toUpperCase();
    })();

    /* ---------- Copy ---------- */
    var TITLES = {
        work: 'Quiet polish for a full day',
        everyday: 'Easy layers, no effort',
        evening: 'A soft evening edit',
        event: 'Understated for the occasion',
        travel: 'Comfort that still looks considered'
    };

    var WEATHER = {
        rain: { tag: 'Rain ready', line: 'The outer layer and boots keep you dry and comfortable.' },
        cold: { tag: 'Cold weather', line: 'Layers keep you warm without adding bulk.' },
        mild: { tag: 'Mild day', line: 'Light enough for the day, with a layer if it cools down.' },
        warm: { tag: 'Warm weather', line: 'Breathable pieces keep things easy in the heat.' }
    };

    var VIBE = {
        polished: 'It leans polished, with clean lines and quiet structure.',
        relaxed: 'It leans relaxed, with softer shapes and easy proportions.'
    };

    var OCCASION_LABEL = {
        work: 'Work', everyday: 'Everyday', evening: 'Evening out', event: 'Event', travel: 'Travel'
    };

    /* ---------- Rules ---------- */
    function pool(items, category) {
        return items.filter(function (i) { return i.category === category; });
    }

    // variant rotates the choice when there is more than one option
    function pick(list, variant) {
        return list.length ? list[variant % list.length] : null;
    }

    function buildLook(opts, variant) {
        var items = W.all();
        var cold = opts.weather === 'cold' || opts.weather === 'rain';
        var formal = opts.occasion === 'work' || opts.occasion === 'event' || opts.occasion === 'evening';

        // Which slots this look needs
        var need = {
            Tops: !(cold && opts.vibe === 'relaxed' && opts.occasion !== 'work') || opts.weather === 'rain',
            Sweaters: cold || opts.vibe === 'relaxed',
            Pants: true,
            Jackets: cold || formal,
            Shoes: true,
            Accessories: opts.weather === 'cold'
        };

        if (opts.weather === 'warm') { need.Sweaters = false; need.Jackets = false; }
        if (opts.vibe === 'polished' && opts.occasion !== 'travel') need.Tops = true;

        var pinned = opts.pinnedId ? W.find(opts.pinnedId) : null;
        if (pinned) need[pinned.category] = true;

        var abayas = pool(items, 'Abayas');
        var useAbaya = (pinned && pinned.category === 'Abayas') ||
            (!pinned && abayas.length && (variant % 2 === 0 || !pool(items, 'Tops').length || !pool(items, 'Pants').length));
        if (useAbaya) {
            need.Abayas = true;
            need.Tops = false;
            need.Pants = false;
            need.Sweaters = false;
        }

        var order = ['Abayas', 'Tops', 'Sweaters', 'Pants', 'Jackets', 'Shoes', 'Accessories'];
        var chosen = [];

        order.forEach(function (category) {
            if (!need[category]) return;
            var piece = pinned && pinned.category === category ? pinned : pick(pool(items, category), variant);
            if (piece) chosen.push(piece);
        });

        var variety = Math.max.apply(null, order.map(function (c) { return pool(items, c).length; }));

        var names = chosen.map(function (c) { return c.name.toLowerCase(); });
        var lead = names.length > 2
            ? 'Start with the ' + names[0] + ', add the ' + names.slice(1, -1).join(', the ') + ' and finish with the ' + names[names.length - 1] + '. '
            : 'Built from ' + names.join(' and ') + '. ';

        return {
            title: TITLES[opts.occasion],
            tag: OCCASION_LABEL[opts.occasion] + ' \u00B7 ' + WEATHER[opts.weather].tag,
            text: lead + WEATHER[opts.weather].line + ' ' + VIBE[opts.vibe],
            items: chosen,
            variety: variety
        };
    }

    /* ---------- Form ---------- */
    var form = $('gen-form');
    var startSelect = $('start-piece');

    function fillStartSelect() {
        while (startSelect.options.length > 1) startSelect.remove(1);
        W.all().forEach(function (item) {
            var option = document.createElement('option');
            option.value = item.id;
            option.textContent = item.name;
            startSelect.appendChild(option);
        });
        var wanted = new URLSearchParams(window.location.search).get('item');
        if (wanted && W.find(wanted)) startSelect.value = wanted;
    }

    function options() {
        function val(name) {
            var input = form.querySelector('input[name="' + name + '"]:checked');
            return input ? input.value : '';
        }
        return {
            occasion: val('occasion'),
            weather: val('weather'),
            vibe: val('vibe'),
            pinnedId: startSelect.value
        };
    }

    /* ---------- Result ---------- */
    var variant = 0;
    var current = null;
    var saved = false;

    function photo(target, src, label, alt) {
        target.setAttribute('data-label', label);
        if (!src) return;
        var img = document.createElement('img');
        img.alt = alt || '';
        img.addEventListener('error', function () { img.remove(); });
        img.src = src;
        target.appendChild(img);
    }

    function setNote(message, success) {
        var note = $('look-note');
        note.textContent = message || '';
        note.classList.toggle('is-success', !!success);
    }

    function setSaved(value) {
        saved = value;
        $('save-look-label').textContent = value ? 'Saved' : 'Save look';
        $('save-look').disabled = value;
    }

    function render(look) {
        $('look-tag').textContent = look.tag;
        $('look-title').textContent = look.title;
        $('look-text').textContent = look.text;

        var list = $('look-items');
        list.innerHTML = '';
        look.items.forEach(function (item) {
            var li = el('li', 'piece-card');
            var a = el('a', 'piece-card__link');
            a.href = '../../pages/app/item-details.html?id=' + encodeURIComponent(item.id);

            var frame = el('span', 'photo piece-card__photo');
            photo(frame, item.img, item.img && item.img.indexOf('data:') !== 0 ? item.img : item.name, item.name);
            a.appendChild(frame);
            a.appendChild(el('span', 'piece-card__name', item.name));
            a.appendChild(el('span', 'piece-card__cat', item.category));
            li.appendChild(a);
            list.appendChild(li);
        });

        $('result-empty').hidden = true;
        $('look').hidden = false;
        setSaved(false);
        setNote(look.variety < 2 ? 'Add more pieces to your closet to get different combinations.' : '');
    }

    function generate(nextVariant) {
        variant = nextVariant;
        current = buildLook(options(), variant);
        if (!current.items.length) {
            $('look').hidden = true;
            $('result-empty').hidden = false;
            return;
        }
        render(current);
    }

    form.addEventListener('submit', function (e) {
        e.preventDefault();
        generate(0);
    });

    $('another').addEventListener('click', function () {
        generate(variant + 1);
    });

    $('save-look').addEventListener('click', function () {
        if (!current || saved) return;
        var ok = W.saveLook({
            id: 'look-' + Date.now(),
            title: current.title,
            tag: current.tag.split(' \u00B7 ')[0],
            img: current.items[0].img || '',
            items: current.items.map(function (i) { return i.id; })
        });
        if (ok) {
            setSaved(true);
            setNote('Saved. You can pick it from the planner.', true);
        } else {
            setNote('We could not save this look. Your browser storage may be full.');
        }
    });

    /* ---------- Init ---------- */
    $('look-note').textContent = 'Loading your closet…';
    loadUserItems().then(function (items) {
        W.setServerItems(items);
        fillStartSelect();
        $('look-note').textContent = '';
        if (startSelect.value) generate(0); // opened from an item page
    }).catch(function (error) {
        W.setServerItems([]);
        if (error.status === 401 || error.status === 403) {
            window.location.assign('/login?next=%2Ffitaura%2Fpages%2Fapp%2Foutfit-generator.html');
            return;
        }
        $('look-note').textContent = error.message;
    });
})();
