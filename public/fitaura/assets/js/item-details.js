/* =====================================================
   FITAURA: item details
   Reads ?id=... from the URL and shows that closet item.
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

    /* ---------- Sidebar user ---------- */
    (function () {
        var name = read('fitaura:name') || 'Maya Reed';
        $('user-name').textContent = name;
        var parts = name.trim().split(/\s+/);
        $('user-avatar').textContent = (parts[0].charAt(0) + (parts.length > 1 ? parts[parts.length - 1].charAt(0) : '')).toUpperCase();
    })();

    /* ---------- Find the item ---------- */
    var params = new URLSearchParams(window.location.search);
    var id = params.get('id');
    var item = id ? W.find(id) : null;

    if (!item) {
        $('missing').hidden = false;
        document.title = 'Item not found | Fitaura';
        return;
    }

    /* ---------- Fill the page ---------- */
    function photo(target, src, label, alt) {
        target.setAttribute('data-label', label);
        if (!src) return;
        var img = document.createElement('img');
        img.alt = alt || '';
        img.addEventListener('error', function () { img.remove(); });
        img.src = src;
        target.insertBefore(img, target.firstChild);
    }

    function render() {
        item = W.find(id) || item;

        document.title = item.name + ' | Fitaura';
        $('item-eyebrow').textContent = item.category + (item.color ? ' \u00B7 ' + item.color : '');
        $('item-title').textContent = item.name;
        $('item-note').textContent = item.note || 'Added by you. Mark it as worn to see how often it earns its place.';

        $('stat-worn').textContent = item.worn + (item.worn === 1 ? ' time' : ' times');
        $('stat-season').textContent = item.season || 'Not set';
        $('stat-fit').textContent = item.fit || 'Not set';

        $('d-category').textContent = item.category;
        $('d-color').textContent = item.color || 'Not set';
        $('d-material').textContent = item.material || 'Not set';

        $('item-badge').hidden = !item.isNew;
        $('remove-btn').hidden = item.id.indexOf('custom-') !== 0;
        $('style-btn').href = 'outfit-generator.html?item=' + encodeURIComponent(item.id);
        $('pairs-link').href = 'outfit-generator.html?item=' + encodeURIComponent(item.id);

        var saved = W.favourites().indexOf(item.id) !== -1;
        $('save-btn').setAttribute('aria-pressed', String(saved));
        $('save-btn').setAttribute('aria-label', saved ? 'Remove from saved items' : 'Save this item');
    }

    var photoBox = $('item-photo');
    photo(photoBox, item.img, item.img && item.img.indexOf('data:') !== 0 ? item.img : item.name, item.name);

    render();
    $('item').hidden = false;

    /* ---------- Wear it with ---------- */
    // Pieces from other categories, in the order that builds a look
    var ORDER = ['Tops', 'Bottoms', 'Knitwear', 'Outerwear', 'Shoes', 'Accessories'];

    function pairings() {
        var picks = [];
        var items = W.all();
        ORDER.forEach(function (category) {
            if (category === item.category || picks.length >= 4) return;
            for (var i = 0; i < items.length; i++) {
                if (items[i].category === category && items[i].id !== item.id) {
                    picks.push(items[i]);
                    return;
                }
            }
        });
        return picks;
    }

    var pairs = pairings();
    if (pairs.length) {
        var grid = $('pairs-grid');
        pairs.forEach(function (p) {
            var li = el('li', 'pair');
            var a = el('a', 'pair__link');
            a.href = '../../pages/app/item-details.html?id=' + encodeURIComponent(p.id);

            var frame = el('span', 'photo pair__photo');
            photo(frame, p.img, p.img && p.img.indexOf('data:') !== 0 ? p.img : p.name, p.name);
            a.appendChild(frame);
            a.appendChild(el('span', 'pair__name', p.name));
            a.appendChild(el('span', 'pair__cat', p.category));
            li.appendChild(a);
            grid.appendChild(li);
        });
        $('pairs').hidden = false;
    }

    /* ---------- Actions ---------- */
    var statusEl = $('item-status');

    function say(message) {
        statusEl.textContent = message;
        clearTimeout(say._t);
        say._t = setTimeout(function () { statusEl.textContent = ''; }, 2800);
    }

    $('save-btn').addEventListener('click', function () {
        var nowSaved = W.toggleFavourite(item.id);
        render();
        say(nowSaved ? 'Saved to your favourites.' : 'Removed from your favourites.');
    });

    $('worn-btn').addEventListener('click', function () {
        W.markWorn(item.id);
        render();
        say('Logged. That is ' + item.worn + (item.worn === 1 ? ' wear.' : ' wears.'));
    });

    $('remove-btn').addEventListener('click', function () {
        if (!window.confirm('Remove "' + item.name + '" from your closet? This cannot be undone.')) return;
        W.removeCustom(item.id);
        window.location.href = 'closet.html';
    });
})();