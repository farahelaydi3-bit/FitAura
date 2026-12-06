(function () {
    'use strict';

    var savedKey = 'fitaura:saved-public-looks';
    var cards = Array.prototype.slice.call(document.querySelectorAll('.look-card'));
    var filters = Array.prototype.slice.call(document.querySelectorAll('.filter-chip'));
    var search = document.getElementById('board-search');
    var empty = document.getElementById('empty-state');
    var dialog = document.getElementById('look-dialog');
    var scrim = document.getElementById('dialog-scrim');
    var currentFilter = 'all';

    var looks = {
        quiet: { title: 'Quiet confidence', eyebrow: 'FITAURA editorial · Work', copy: 'Clean lines and soft structure for a full day. Use the palette as inspiration and find your own version in your closet.', image: '../../assets/images/classic-outfit.jpg', source: 'FITAURA editorial', pieces: [['Ivory shirt', '../../assets/images/item-ivory-shirt.jpg', 'Style inspiration'], ['Straight-leg denim', '../../assets/images/item-straight-leg-denim.jpg', 'Style inspiration'], ['Camel ankle boots', '../../assets/images/item-camel-boots.jpg', 'Style inspiration']] },
        soft: { title: 'Soft layers', eyebrow: 'FITAURA editorial · Everyday', copy: 'A relaxed combination built around comfortable layers and pieces you can wear again.', image: '../../assets/images/relaxed-outfit.jpg', source: 'FITAURA editorial', pieces: [['Grey cardigan', '../../assets/images/item-grey-cardigan.jpg', 'Style inspiration'], ['Blue denim', '../../assets/images/item-straight-leg-denim.jpg', 'Style inspiration']] },
        dinner: { title: 'Dinner, your way', eyebrow: 'Sponsored by Maison Row', copy: 'An evening outfit featuring a Maison Row piece. Other pieces are shown as styling inspiration.', image: '../../assets/images/romantic-outfit.jpg', sponsored: true, source: 'Maison Row', pieces: [['Evening layer', '../../assets/images/Chocolate-wool-coat.jpg', 'Featured product · Maison Row'], ['Neutral boots', '../../assets/images/item-camel-boots.jpg', 'Style inspiration']] },
        weekend: { title: 'Weekend ease', eyebrow: 'Sponsored by Common Thread', copy: 'A relaxed formula featuring a cardigan from Common Thread, styled with other everyday pieces.', image: '../../assets/images/sweetwear-outfit.jpg', sponsored: true, source: 'Common Thread', pieces: [['Soft grey cardigan', '../../assets/images/item-grey-cardigan.jpg', 'Featured product · Common Thread'], ['Straight denim', '../../assets/images/item-straight-leg-denim.jpg', 'Style inspiration']] },
        layer: { title: 'The finishing layer', eyebrow: 'Sponsored by Form Studio', copy: 'A workwear look featuring a Form Studio piece. Other pieces are shown as styling inspiration.', image: '../../assets/images/minimal-outfit.png', sponsored: true, source: 'Form Studio', pieces: [['Structured coat', '../../assets/images/Chocolate-wool-coat.jpg', 'Featured product · Form Studio'], ['Ivory shirt', '../../assets/images/item-ivory-shirt.jpg', 'Style inspiration']] },
        modern: { title: 'Modern romantic', eyebrow: 'FITAURA editorial · Occasion', copy: 'A little softness, balanced with familiar pieces from your own closet.', image: '../../assets/images/expressive-outfit.jpg', source: 'FITAURA editorial', pieces: [['Soft knit', '../../assets/images/item-grey-cardigan.jpg', 'Style inspiration'], ['Camel boots', '../../assets/images/item-camel-boots.jpg', 'Style inspiration']] }
    };

    function loadSaved() {
        try {
            var value = JSON.parse(localStorage.getItem(savedKey));
            return Array.isArray(value) ? value : [];
        } catch (e) { return []; }
    }

    function saveSaved(value) {
        try { localStorage.setItem(savedKey, JSON.stringify(value)); } catch (e) { }
    }

    function updateCards() {
        var query = search.value.trim().toLowerCase();
        var visible = 0;
        cards.forEach(function (card) {
            var categories = card.getAttribute('data-category').split(' ');
            var matchesFilter = currentFilter === 'all' || categories.indexOf(currentFilter) !== -1;
            var matchesSearch = !query || card.getAttribute('data-title').indexOf(query) !== -1;
            card.hidden = !(matchesFilter && matchesSearch);
            if (!card.hidden) visible++;
        });
        empty.hidden = visible !== 0;
    }

    filters.forEach(function (button) {
        button.addEventListener('click', function () {
            currentFilter = button.getAttribute('data-filter');
            filters.forEach(function (item) {
                var active = item === button;
                item.classList.toggle('is-active', active);
                item.setAttribute('aria-pressed', String(active));
            });
            updateCards();
        });
    });
    document.querySelectorAll('[data-board-filter]').forEach(function (button) {
        button.addEventListener('click', function () {
            var category = button.getAttribute('data-board-filter');
            var matchingFilter = filters.find(function (filter) { return filter.getAttribute('data-filter') === category; });
            if (matchingFilter) matchingFilter.click();
            document.getElementById('looks-grid').scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
    });
    search.addEventListener('input', updateCards);

    document.querySelectorAll('[data-save]').forEach(function (button) {
        var key = button.getAttribute('data-save');
        var saved = loadSaved();
        var isSaved = saved.indexOf(key) !== -1;
        button.setAttribute('aria-pressed', String(isSaved));
        button.innerHTML = (isSaved ? '♥ <span>Saved</span>' : '♡ <span>Save look</span>');
        button.addEventListener('click', function () {
            var list = loadSaved();
            var index = list.indexOf(key);
            if (index === -1) list.push(key); else list.splice(index, 1);
            saveSaved(list);
            var active = index === -1;
            button.setAttribute('aria-pressed', String(active));
            button.innerHTML = active ? '♥ <span>Saved</span>' : '♡ <span>Save look</span>';
        });
    });

    function closeDialog() {
        if (dialog.open) dialog.close();
        scrim.hidden = true;
    }

    function openLook(key) {
        var look = looks[key];
        if (!look) return;
        document.getElementById('dialog-title').textContent = look.title;
        document.getElementById('dialog-eyebrow').textContent = look.eyebrow;
        document.getElementById('dialog-copy').textContent = look.copy;
        var disclosure = document.getElementById('dialog-disclosure');
        disclosure.hidden = !look.sponsored;
        if (look.sponsored) {
            disclosure.textContent = 'Sponsored placement from ' + look.source + '. The featured product is identified below; Fitaura displays it and does not process purchases.';
        }
        var image = document.getElementById('dialog-image');
        image.src = look.image;
        image.alt = look.title;
        image.style.display = '';
        var productList = document.getElementById('dialog-products');
        productList.innerHTML = '';
        look.pieces.forEach(function (piece) {
            var row = document.createElement('div');
            row.className = 'dialog-product';
            var thumb = document.createElement('img');
            thumb.className = 'dialog-product__thumb';
            thumb.src = piece[1];
            thumb.alt = '';
            thumb.onerror = function () { thumb.hidden = true; };
            var copy = document.createElement('div');
            copy.className = 'dialog-product__copy';
            var name = document.createElement('strong');
            name.textContent = piece[0];
            var note = document.createElement('span');
            note.textContent = piece[2];
            copy.appendChild(name);
            copy.appendChild(note);
            row.appendChild(thumb);
            row.appendChild(copy);
            productList.appendChild(row);
        });
        scrim.hidden = false;
        if (typeof dialog.showModal === 'function') dialog.showModal();
        else dialog.setAttribute('open', '');
    }

    document.querySelectorAll('[data-look]').forEach(function (button) {
        button.addEventListener('click', function () { openLook(button.getAttribute('data-look')); });
    });
    document.querySelector('.look-dialog__close').addEventListener('click', closeDialog);
    scrim.addEventListener('click', closeDialog);
    dialog.addEventListener('click', function (event) {
        if (event.target === dialog) closeDialog();
    });
    dialog.addEventListener('close', function () { scrim.hidden = true; });
})();
