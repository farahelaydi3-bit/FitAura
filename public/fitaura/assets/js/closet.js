/* =====================================================
   FITAURA: closet page
   - renders items from the ITEMS list
   - search, category chips, colour filter, saved-only, sorting
   - heart button saves items (kept in localStorage)
   Replace ITEMS with data from your backend when you have one.
   ===================================================== */
(function () {
    'use strict';

    var FAV_KEY = 'fitaura:favourites';

    /* ---------- Data ---------- */
    // "added" is the order they were added (higher = newer)
    var ITEMS = window.FitauraWardrobe.base();

    // Items added through the "Add an item" dialog
    var CUSTOM_KEY = 'fitaura:custom-items';
    var BASE_COUNT = 84; // total shown in the header before any custom items

    function loadCustom() {
        try {
            var saved = JSON.parse(localStorage.getItem(CUSTOM_KEY));
            return Array.isArray(saved) ? saved : [];
        } catch (e) { return []; }
    }

    var customItems = loadCustom();
    customItems.forEach(function (item) { ITEMS.push(item); });

    function saveCustom() {
        try {
            localStorage.setItem(CUSTOM_KEY, JSON.stringify(customItems));
            return true;
        } catch (e) { return false; }
    }

    /* ---------- Elements ---------- */
    function $(id) { return document.getElementById(id); }

    var grid = $('closet-grid');
    var emptyBox = $('empty');
    var statusEl = $('status');
    var searchInput = $('search-input');
    var sortSelect = $('sort-select');
    var chipsBox = $('chips');
    var filtersBtn = $('filters-btn');
    var filtersPanel = $('filters-panel');
    var colorBox = $('color-filters');
    var savedOnly = $('saved-only');

    /* ---------- State ---------- */
    var state = {
        query: '',
        category: 'All',
        sort: 'recent',
        colors: [],
        savedOnly: false
    };

    var favourites = loadFavourites();

    function loadFavourites() {
        try {
            var saved = JSON.parse(localStorage.getItem(FAV_KEY));
            return Array.isArray(saved) ? saved : [];
        } catch (e) { return []; }
    }

    function saveFavourites() {
        try { localStorage.setItem(FAV_KEY, JSON.stringify(favourites)); } catch (e) { }
    }

    /* ---------- Sidebar user ---------- */
    (function () {
        var name = 'Maya Reed';
        try { name = localStorage.getItem('fitaura:name') || name; } catch (e) { }
        $('user-name').textContent = name;
        $('user-avatar').textContent = name.split(' ').map(function (p) { return p.charAt(0); }).join('').slice(0, 2).toUpperCase();
    })();

    /* ---------- Filtering + sorting ---------- */
    function visibleItems() {
        var q = state.query.trim().toLowerCase();

        var list = ITEMS.filter(function (item) {
            if (state.category !== 'All' && item.category !== state.category) return false;
            if (state.colors.length && state.colors.indexOf(item.color) === -1) return false;
            if (state.savedOnly && favourites.indexOf(item.id) === -1) return false;
            if (q) {
                var haystack = (item.name + ' ' + item.category + ' ' + (item.color || '')).toLowerCase();
                if (haystack.indexOf(q) === -1) return false;
            }
            return true;
        });

        list.sort(function (a, b) {
            switch (state.sort) {
                case 'most-worn': return b.worn - a.worn;
                case 'least-worn': return a.worn - b.worn;
                case 'name': return a.name.localeCompare(b.name);
                default: return b.added - a.added;
            }
        });

        return list;
    }

    /* ---------- Rendering ---------- */
    function el(tag, className, text) {
        var node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined) node.textContent = text;
        return node;
    }

    function buildCard(item) {
        var li = el('li', 'piece');
        var saved = favourites.indexOf(item.id) !== -1;

        var media = el('div', 'piece__media');

        var link = el('a', 'piece__link');
        link.href = '../../pages/app/item-details.html?id=' + encodeURIComponent(item.id);

        var photo = el('span', 'photo piece__photo');
        photo.setAttribute('data-label', item.img && item.img.indexOf('data:') !== 0 ? item.img : item.name);
        if (item.img) {
            var img = document.createElement('img');
            img.alt = item.name;
            img.addEventListener('error', function () { img.remove(); });
            img.src = item.img;
            photo.appendChild(img);
        }
        link.appendChild(photo);
        media.appendChild(link);

        if (item.isNew) media.appendChild(el('span', 'piece__badge', 'New'));

        var btn = el('button', 'piece__save');
        btn.type = 'button';
        btn.setAttribute('data-id', item.id);
        btn.setAttribute('aria-pressed', String(saved));
        btn.setAttribute('aria-label', 'Save ' + item.name);
        btn.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#icon-heart"/></svg>';
        media.appendChild(btn);

        li.appendChild(media);
        li.appendChild(el('span', 'piece__name', item.name));
        li.appendChild(el('span', 'piece__meta', item.category + (item.color ? ' · ' + item.color : '')));
        li.appendChild(el('span', 'piece__worn', 'Worn ' + item.worn + (item.worn === 1 ? ' time' : ' times')));
        return li;
    }

    function render() {
        var list = visibleItems();

        grid.innerHTML = '';
        list.forEach(function (item) { grid.appendChild(buildCard(item)); });

        var none = list.length === 0;
        emptyBox.hidden = !none;
        grid.hidden = none;

        statusEl.textContent = none
            ? 'No items match your filters.'
            : list.length + (list.length === 1 ? ' item shown.' : ' items shown.');
    }

    function renderColorChips() {
        var colors = [];
        ITEMS.forEach(function (item) {
            if (item.color && colors.indexOf(item.color) === -1) colors.push(item.color);
        });
        colors.sort();

        colors.forEach(function (color) {
            var chip = el('button', 'color-chip', color);
            chip.type = 'button';
            chip.setAttribute('data-color', color);
            chip.setAttribute('aria-pressed', 'false');
            colorBox.appendChild(chip);
        });
    }

    /* ---------- Events ---------- */
    searchInput.addEventListener('input', function () {
        state.query = searchInput.value;
        render();
    });

    sortSelect.addEventListener('change', function () {
        state.sort = sortSelect.value;
        render();
    });

    chipsBox.addEventListener('click', function (e) {
        var chip = e.target.closest('.chip');
        if (!chip) return;

        state.category = chip.getAttribute('data-category');
        chipsBox.querySelectorAll('.chip').forEach(function (c) {
            var on = c === chip;
            c.classList.toggle('is-active', on);
            c.setAttribute('aria-pressed', String(on));
        });
        render();
    });

    filtersBtn.addEventListener('click', function () {
        var open = filtersPanel.hidden;
        filtersPanel.hidden = !open;
        filtersBtn.setAttribute('aria-expanded', String(open));
    });

    colorBox.addEventListener('click', function (e) {
        var chip = e.target.closest('.color-chip');
        if (!chip) return;

        var color = chip.getAttribute('data-color');
        var index = state.colors.indexOf(color);
        if (index === -1) state.colors.push(color);
        else state.colors.splice(index, 1);

        chip.setAttribute('aria-pressed', String(index === -1));
        render();
    });

    savedOnly.addEventListener('change', function () {
        state.savedOnly = savedOnly.checked;
        render();
    });

    function clearFilters() {
        state.colors = [];
        state.savedOnly = false;
        state.query = '';
        state.category = 'All';

        searchInput.value = '';
        savedOnly.checked = false;
        colorBox.querySelectorAll('.color-chip').forEach(function (c) {
            c.setAttribute('aria-pressed', 'false');
        });
        chipsBox.querySelectorAll('.chip').forEach(function (c) {
            var on = c.getAttribute('data-category') === 'All';
            c.classList.toggle('is-active', on);
            c.setAttribute('aria-pressed', String(on));
        });
        render();
    }

    $('clear-filters').addEventListener('click', clearFilters);
    $('empty-reset').addEventListener('click', clearFilters);

    // Heart buttons (one listener for the whole grid)
    grid.addEventListener('click', function (e) {
        var btn = e.target.closest('.piece__save');
        if (!btn) return;

        var id = btn.getAttribute('data-id');
        var index = favourites.indexOf(id);
        if (index === -1) favourites.push(id);
        else favourites.splice(index, 1);
        saveFavourites();

        btn.setAttribute('aria-pressed', String(index === -1));

        // If "saved only" is on, an unsaved item should disappear
        if (state.savedOnly) render();
    });

    /* ---------- Add item dialog ---------- */
    var modal = $('add-modal');
    var addForm = $('add-form');
    var nameInput = $('item-name');
    var categorySelect = $('item-category');
    var fileInput = $('photo-file');
    var dropzone = $('dropzone');
    var preview = $('dz-preview');
    var photoError = $('photo-error');
    var pickedPhoto = null; // resized data URL
    var MAX_BYTES = 5 * 1024 * 1024;

    function updateCount() {
        $('closet-count').textContent = (BASE_COUNT + customItems.length) + ' items \u00B7 Spring / Summer';
    }

    function setFieldError(input, errorId, show) {
        var err = $(errorId);
        err.hidden = !show;
        if (show) input.setAttribute('aria-invalid', 'true');
        else input.removeAttribute('aria-invalid');
    }

    function showPhotoError(message) {
        photoError.textContent = message || '';
        photoError.hidden = !message;
    }

    function resetPhoto() {
        pickedPhoto = null;
        fileInput.value = '';
        preview.hidden = true;
        preview.removeAttribute('src');
        dropzone.classList.remove('has-photo');
        $('dz-title').textContent = 'Add a clear item photo';
        $('dz-sub').textContent = 'Use a neutral background for the best result.';
        $('photo-pick').textContent = 'Choose photo';
        showPhotoError('');
    }

    function resetForm() {
        addForm.reset();
        resetPhoto();
        setFieldError(nameInput, 'name-error', false);
        setFieldError(categorySelect, 'category-error', false);
    }

    function openModal() {
        resetForm();
        if (typeof modal.showModal === 'function') modal.showModal();
        else modal.setAttribute('open', '');
        nameInput.focus();
    }

    function closeModal() {
        if (typeof modal.close === 'function') modal.close();
        else modal.removeAttribute('open');
        $('add-item-btn').focus();
    }

    // Resize so the photo fits in localStorage
    function processPhoto(file) {
        showPhotoError('');

        if (['image/jpeg', 'image/png'].indexOf(file.type) === -1) {
            showPhotoError('Please choose a JPG or PNG image.');
            return;
        }
        if (file.size > MAX_BYTES) {
            showPhotoError('That file is over 5MB. Please choose a smaller one.');
            return;
        }

        var reader = new FileReader();
        reader.onload = function () {
            var img = new Image();
            img.onload = function () {
                var max = 800;
                var scale = Math.min(1, max / Math.max(img.width, img.height));
                var canvas = document.createElement('canvas');
                canvas.width = Math.round(img.width * scale);
                canvas.height = Math.round(img.height * scale);
                var ctx = canvas.getContext('2d');
                ctx.fillStyle = '#fff';
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

                pickedPhoto = canvas.toDataURL('image/jpeg', 0.82);
                preview.src = pickedPhoto;
                preview.hidden = false;
                dropzone.classList.add('has-photo');
                $('dz-title').textContent = file.name;
                $('dz-sub').textContent = 'Looking good. You can swap it any time.';
                $('photo-pick').textContent = 'Change photo';
            };
            img.onerror = function () { showPhotoError('We could not read that image. Please try another.'); };
            img.src = reader.result;
        };
        reader.readAsDataURL(file);
    }

    $('add-item-btn').addEventListener('click', openModal);
    $('add-close').addEventListener('click', closeModal);
    $('add-cancel').addEventListener('click', closeModal);

    // Click on the backdrop closes the dialog
    modal.addEventListener('click', function (e) {
        if (e.target === modal) closeModal();
    });

    $('photo-pick').addEventListener('click', function () { fileInput.click(); });

    fileInput.addEventListener('change', function () {
        var file = fileInput.files && fileInput.files[0];
        if (file) processPhoto(file);
    });

    // Drag and drop onto the dashed area
    ['dragenter', 'dragover'].forEach(function (type) {
        dropzone.addEventListener(type, function (e) {
            e.preventDefault();
            dropzone.classList.add('is-dragover');
        });
    });
    ['dragleave', 'drop'].forEach(function (type) {
        dropzone.addEventListener(type, function (e) {
            e.preventDefault();
            dropzone.classList.remove('is-dragover');
        });
    });
    dropzone.addEventListener('drop', function (e) {
        var file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
        if (file) processPhoto(file);
    });

    nameInput.addEventListener('input', function () { setFieldError(nameInput, 'name-error', false); });
    categorySelect.addEventListener('change', function () { setFieldError(categorySelect, 'category-error', false); });

    addForm.addEventListener('submit', function (e) {
        e.preventDefault();

        var name = nameInput.value.trim();
        var category = categorySelect.value;
        var badName = !name;
        var badCategory = !category;

        setFieldError(nameInput, 'name-error', badName);
        setFieldError(categorySelect, 'category-error', badCategory);

        if (badName) { nameInput.focus(); return; }
        if (badCategory) { categorySelect.focus(); return; }

        var newest = ITEMS.reduce(function (max, i) { return Math.max(max, i.added); }, 0);
        var item = {
            id: 'custom-' + Date.now(),
            name: name,
            category: category,
            color: '',
            worn: 0,
            added: newest + 1,
            isNew: true,
            img: pickedPhoto || ''
        };

        ITEMS.push(item);
        customItems.push(item);

        if (!saveCustom()) {
            // Storage full: keep the item for this session without the photo
            item.img = '';
            saveCustom();
        }

        updateCount();
        closeModal();

        // Show the new item first
        sortSelect.value = 'recent';
        state.sort = 'recent';
        clearFilters();
        statusEl.textContent = name + ' was added to your closet.';
    });

    /* ---------- Init ---------- */
    renderColorChips();
    updateCount();
    render();
})();