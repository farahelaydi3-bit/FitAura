/* =====================================================
   FITAURA: shared wardrobe data
   One place for the sample items, favourites, worn counts
   and saved looks. Used by the closet, item details,
   outfit generator and planner pages.
   Replace the BASE list with data from your backend later.
   ===================================================== */
(function () {
    'use strict';

    var CUSTOM_KEY = 'fitaura:custom-items';
    var WORN_KEY = 'fitaura:worn';
    var FAV_KEY = 'fitaura:favourites';
    var LOOKS_KEY = 'fitaura:saved-looks';
    var serverItems = null;

    // "added" is the order they were added (higher = newer)
    var BASE = [
        {
            id: 'ivory-silk-shirt', name: 'Ivory silk shirt', category: 'Tops', color: 'Ivory', worn: 2, added: 6, isNew: true, img: 'images/item-ivory-shirt.jpg',
            material: 'Silk', season: 'Spring / Summer', fit: 'Relaxed', note: 'A quiet, polished base that works tucked or loose.'
        },
        {
            id: 'straight-leg-denim', name: 'Straight-leg denim', category: 'Pants', color: 'Blue', worn: 3, added: 5, img: 'images/item-straight-leg-denim.jpg',
            material: 'Cotton denim', season: 'All year', fit: 'Straight', note: 'Your everyday anchor. Dresses up with boots, down with sweaters.'
        },
        {
            id: 'camel-ankle-boots', name: 'Camel ankle boots', category: 'Shoes', color: 'Brown', worn: 4, added: 4, img: 'images/item-camel-boots.jpg',
            material: 'Leather', season: 'Autumn / Spring', fit: 'True to size', note: 'Warm neutral that grounds almost every look you own.'
        },
        {
            id: 'soft-grey-cardigan', name: 'Soft grey cardigan', category: 'Sweaters', color: 'Grey', worn: 5, added: 3, img: 'images/item-grey-cardigan.jpg',
            material: 'Wool blend', season: 'Autumn / Winter', fit: 'Relaxed', note: 'The comfortable layer that keeps a look soft.'
        },
        {
            id: 'chocolate-wool-coat', name: 'Chocolate wool coat', category: 'Jackets', color: 'Brown', worn: 6, added: 2, img: 'images/item-wool-coat.jpg',
            material: 'Wool', season: 'Autumn / Winter', fit: 'Tailored', note: 'Adds structure and polish to simple outfits.'
        },
        {
            id: 'rust-knit-beanie', name: 'Rust knit beanie', category: 'Accessories', color: 'Rust', worn: 3, added: 1, img: 'images/item-beanie.jpg',
            material: 'Knit', season: 'Autumn / Winter', fit: 'One size', note: 'A warm pop of colour for cold days.'
        }
    ];

    function getJSON(key, fallback) {
        try {
            var v = JSON.parse(localStorage.getItem(key));
            return v === null || v === undefined ? fallback : v;
        } catch (e) { return fallback; }
    }

    function setJSON(key, value) {
        try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; }
    }

    function clone(o) { return JSON.parse(JSON.stringify(o)); }

    // Sample items, with any "worn today" counts added on top
    function base() {
        var extra = getJSON(WORN_KEY, {});
        return clone(BASE).map(function (item) {
            item.worn += extra[item.id] || 0;
            return item;
        });
    }

    // Items added through the closet's "Add an item" dialog
    function custom() {
        var list = getJSON(CUSTOM_KEY, []);
        return Array.isArray(list) ? list.map(function (item) {
            var labels = { Bottoms: 'Pants', Knitwear: 'Sweaters', Outerwear: 'Jackets' };
            item.category = labels[item.category] || item.category;
            return item;
        }) : [];
    }

    function all() {
        if (serverItems !== null) {
            return clone(serverItems).sort(function (a, b) { return b.added - a.added; });
        }
        return custom().concat(base()).sort(function (a, b) { return b.added - a.added; });
    }

    function find(id) {
        var items = all();
        for (var i = 0; i < items.length; i++) {
            if (String(items[i].id) === String(id)) return items[i];
        }
        return null;
    }

    function markWorn(id) {
        if (id.indexOf('custom-') === 0) {
            var list = custom();
            list.forEach(function (item) { if (item.id === id) item.worn = (item.worn || 0) + 1; });
            return setJSON(CUSTOM_KEY, list);
        }
        var extra = getJSON(WORN_KEY, {});
        extra[id] = (extra[id] || 0) + 1;
        return setJSON(WORN_KEY, extra);
    }

    function removeCustom(id) {
        return setJSON(CUSTOM_KEY, custom().filter(function (item) { return item.id !== id; }));
    }

    function favourites() {
        var list = getJSON(FAV_KEY, []);
        return Array.isArray(list) ? list : [];
    }

    // Returns true when the item is now saved
    function toggleFavourite(id) {
        var list = favourites();
        var index = list.indexOf(id);
        if (index === -1) list.push(id); else list.splice(index, 1);
        setJSON(FAV_KEY, list);
        return index === -1;
    }

    function savedLooks() {
        var list = getJSON(LOOKS_KEY, []);
        return Array.isArray(list) ? list : [];
    }

    function saveLook(look) {
        var list = savedLooks();
        list.unshift(look);
        return setJSON(LOOKS_KEY, list);
    }

    function setServerItems(items) {
        serverItems = Array.isArray(items) ? clone(items) : [];
        return all();
    }

    window.FitauraWardrobe = {
        base: base,
        custom: custom,
        all: all,
        find: find,
        markWorn: markWorn,
        removeCustom: removeCustom,
        favourites: favourites,
        toggleFavourite: toggleFavourite,
        savedLooks: savedLooks,
        saveLook: saveLook,
        setServerItems: setServerItems
    };
})();
