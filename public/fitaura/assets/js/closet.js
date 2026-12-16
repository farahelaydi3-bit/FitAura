/* FITAURA closet page backed by Laravel. */
(function () {
    'use strict';

    var ITEMS = [];

    function cookie(name) {
        var prefix = name + '=';
        var entry = document.cookie.split('; ').find(function (part) { return part.indexOf(prefix) === 0; });
        return entry ? decodeURIComponent(entry.slice(prefix.length)) : '';
    }

    async function api(url, options) {
        options = options || {};
        var method = options.method || 'GET';
        var headers = { Accept: 'application/json' };
        var request = { method: method, credentials: 'same-origin', headers: headers };

        if (options.formData) request.body = options.formData;
        else if (options.body !== undefined) {
            headers['Content-Type'] = 'application/json';
            request.body = JSON.stringify(options.body);
        }

        if (method !== 'GET' && method !== 'HEAD') {
            await fetch('/sanctum/csrf-cookie', { credentials: 'same-origin' });
            var xsrf = cookie('XSRF-TOKEN');
            if (xsrf) headers['X-XSRF-TOKEN'] = xsrf;
        }

        var response = await fetch(url, request);
        var data = await response.json().catch(function () { return {}; });
        if (!response.ok) {
            var error = new Error(data.message || 'We could not save that change. Please try again.');
            error.status = response.status;
            error.data = data;
            throw error;
        }
        return data;
    }

    var clothingModelClientPromise;

    async function preparePhoto(image, category) {
        var labels = {
            Tops: 'upper',
            Knitwear: 'upper',
            Outerwear: 'upper',
            Bottoms: 'lower'
        };
        var label = labels[category];
        if (!label) throw new Error('This free clothing model supports tops, knitwear, outerwear, and bottoms.');

        if (!clothingModelClientPromise) {
            clothingModelClientPromise = import('https://cdn.jsdelivr.net/npm/@gradio/client@2.8.0/dist/index.min.js')
                .then(function (module) {
                    return module.Client.connect('tryonlabs/tryon-cloth-segmentation').then(function (client) {
                        return { client: client, handleFile: module.handle_file };
                    });
                });
        }

        var tools = await clothingModelClientPromise;
        var result = await tools.client.predict('/extract_clothes', {
            input_img: tools.handleFile(image),
            cls: label
        });
        var output = result && result.data && result.data[0];
        var cutout;
        if (output instanceof Blob) {
            cutout = output;
        } else {
            var outputUrl = typeof output === 'string' ? output : output && (output.url || output.path);
            if (!outputUrl) throw new Error('The clothing model did not return an image.');
            var response = await fetch(outputUrl);
            if (!response.ok) throw new Error('Could not download the prepared clothing photo.');
            cutout = await response.blob();
        }
        return await frameCatalogPhoto(cutout);
    }

    async function frameCatalogPhoto(cutout) {
        var image = await createImageBitmap(cutout);
        var canvas = document.createElement('canvas');
        canvas.width = 1024;
        canvas.height = 1024;
        var context = canvas.getContext('2d');
        context.fillStyle = '#f2f2f0';
        context.fillRect(0, 0, canvas.width, canvas.height);
        var scale = Math.min(900 / image.width, 900 / image.height);
        var width = image.width * scale;
        var height = image.height * scale;
        context.filter = 'contrast(1.03)';
        context.drawImage(image, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);
        image.close();

        return new Promise(function (resolve, reject) {
            canvas.toBlob(function (blob) {
                if (blob) resolve(blob);
                else reject(new Error('Could not finish the clothing photo.'));
            }, 'image/jpeg', 0.94);
        });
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

    function renderUser(user) {
        var name = (user && user.name ? user.name : '').trim() || 'Account';
        $('user-name').textContent = name;
        $('user-avatar').textContent = name.split(/\s+/).map(function (part) { return part.charAt(0); }).join('').slice(0, 2).toUpperCase();
        $('user-plan').textContent = user && user.plan_name ? user.plan_name : 'Free plan';
    }

    /* ---------- Filtering + sorting ---------- */
    function visibleItems() {
        var q = state.query.trim().toLowerCase();

        var list = ITEMS.filter(function (item) {
            if (state.category !== 'All' && item.category !== state.category) return false;
            if (state.colors.length && state.colors.indexOf(item.color) === -1) return false;
            if (state.savedOnly && !item.is_favorite) return false;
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
        var saved = Boolean(item.is_favorite);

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
        if (none && ITEMS.length === 0) {
            $('empty-title').textContent = 'Your closet is empty.';
            $('empty-text').textContent = 'Add your first clothing item to start building your wardrobe.';
        } else {
            $('empty-title').textContent = 'Nothing matches yet.';
            $('empty-text').textContent = 'Try a different search or clear your filters.';
        }
        emptyBox.hidden = !none;
        grid.hidden = none;

        statusEl.textContent = none
            ? 'No items match your filters.'
            : list.length + (list.length === 1 ? ' item shown.' : ' items shown.');
    }

    function renderColorChips() {
        var colors = [];
        colorBox.innerHTML = '';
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

    // Save state for each item belongs to the user's database row.
    grid.addEventListener('click', async function (e) {
        var btn = e.target.closest('.piece__save');
        if (!btn) return;

        var id = btn.getAttribute('data-id');
        var item = ITEMS.find(function (entry) { return String(entry.id) === String(id); });
        if (!item) return;
        var next = !item.is_favorite;
        btn.disabled = true;
        try {
            var result = await api('/api/user/clothing-items/' + encodeURIComponent(id) + '/favorite', {
                method: 'PUT', body: { is_favorite: next }
            });
            item.is_favorite = Boolean(result.is_favorite);
            btn.setAttribute('aria-pressed', String(item.is_favorite));
            if (state.savedOnly && !item.is_favorite) render();
        } catch (error) {
            statusEl.textContent = error.message;
        } finally {
            btn.disabled = false;
        }
    });

    /* ---------- Add item dialog ---------- */
    var modal = $('add-modal');
    var addForm = $('add-form');
    var nameInput = $('item-name');
    var categorySelect = $('item-category');
    var colorInput = $('item-color');
    var photoProgress = $('photo-progress');
    var photoToast = $('photo-toast');
    var photoToastTimer = null;
    var fileInput = $('photo-file');
    var dropzone = $('dropzone');
    var preview = $('dz-preview');
    var photoError = $('photo-error');
    var pickedPhoto = null; // Original photo is retained with the clothing cutout.
    var processedPhoto = null;
    var MAX_BYTES = 5 * 1024 * 1024;
    var submitButton = addForm.querySelector('[type="submit"]');

    function updateCount() {
        $('closet-count').textContent = ITEMS.length + (ITEMS.length === 1 ? ' item' : ' items');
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

    function showPhotoToast(message) {
        window.clearTimeout(photoToastTimer);
        photoToast.textContent = message || '';
        photoToast.hidden = !message;
        if (message) {
            photoToastTimer = window.setTimeout(function () {
                photoToast.hidden = true;
            }, 7000);
        }
    }

    function resetPhoto() {
        var source = preview.getAttribute('src') || '';
        if (source.indexOf('blob:') === 0) URL.revokeObjectURL(source);
        pickedPhoto = null;
        processedPhoto = null;
        fileInput.value = '';
        preview.hidden = true;
        preview.removeAttribute('src');
        dropzone.classList.remove('has-photo');
        $('dz-title').textContent = 'Add a clear item photo';
        $('dz-sub').textContent = 'JPG, PNG or WebP · Up to 5MB';
        $('photo-pick').textContent = 'Choose photo';
        showPhotoError('');
        showPhotoToast('');
        photoProgress.hidden = true;
        photoProgress.textContent = '';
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

    // Keep the original upload intact so future AI processing has the best source.
    function processPhoto(file) {
        showPhotoError('');
        showPhotoToast('');

        if (['image/jpeg', 'image/png', 'image/webp'].indexOf(file.type) === -1) {
            resetPhoto();
            showPhotoError('Please choose a JPG, PNG, or WebP image.');
            return;
        }
        if (file.size > MAX_BYTES) {
            resetPhoto();
            showPhotoError('That file is over 5MB. Please choose a smaller one.');
            return;
        }

        resetPhoto();
        pickedPhoto = file;
        preview.src = URL.createObjectURL(file);
        preview.hidden = false;
        dropzone.classList.add('has-photo');
        $('dz-title').textContent = file.name;
        $('dz-sub').textContent = 'Choose the item category, then add it to remove the background.';
        $('photo-pick').textContent = 'Change photo';
        photoProgress.hidden = false;
        photoProgress.textContent = 'A free clothing model will isolate the item when you add it.';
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

    addForm.addEventListener('submit', async function (e) {
        e.preventDefault();

        var name = nameInput.value.trim();
        var category = categorySelect.value;
        var badName = !name;
        var badCategory = !category;

        setFieldError(nameInput, 'name-error', badName);
        setFieldError(categorySelect, 'category-error', badCategory);

        if (badName) { nameInput.focus(); return; }
        if (badCategory) { categorySelect.focus(); return; }
        if (!pickedPhoto) {
            showPhotoError('Please choose a photo for this item.');
            $('photo-pick').focus();
            return;
        }

        var body = new FormData();
        body.append('name', name);
        body.append('category', category);
        if (colorInput.value.trim()) body.append('color', colorInput.value.trim());
        body.append('image', pickedPhoto, pickedPhoto.name || 'closet-item.jpg');
        submitButton.disabled = true;
        submitButton.textContent = 'Saving item…';
        showPhotoError('');
        try {
            processedPhoto = null;
            var supportedCategory = ['Tops', 'Knitwear', 'Outerwear', 'Bottoms'].indexOf(category) !== -1;
            var photoFallbackNote = supportedCategory
                ? 'The free image model is busy. The original photo was saved.'
                : 'Free cutouts currently support tops, knitwear, outerwear, and bottoms. The original photo was saved.';
            if (supportedCategory) {
                submitButton.textContent = 'Preparing photo…';
                photoProgress.hidden = false;
                photoProgress.textContent = 'Removing the background and isolating the clothing item…';
                try {
                    processedPhoto = await preparePhoto(pickedPhoto, category);
                    var oldPreview = preview.getAttribute('src') || '';
                    if (oldPreview.indexOf('blob:') === 0) URL.revokeObjectURL(oldPreview);
                    preview.src = URL.createObjectURL(processedPhoto);
                    $('dz-sub').textContent = 'Clothing cutout ready · Original saved too';
                } catch (processingError) {
                    console.warn('Free clothing model unavailable; continuing with the original photo.', processingError);
                    showPhotoToast('The free image model is busy right now. Your original photo will still be saved.');
                }
            }
            if (processedPhoto) {
                body.append('processed_image', processedPhoto, processedPhoto.type === 'image/png' ? 'closet-item-clean.png' : 'closet-item-clean.jpg');
            }
            photoProgress.hidden = false;
            photoProgress.textContent = processedPhoto ? 'Photo is ready. Saving your item…' : 'Saving the original photo…';
            var response = await api('/api/user/clothing-items', { method: 'POST', formData: body });
            ITEMS.push(response.item);
            renderColorChips();
            updateCount();
            closeModal();
            sortSelect.value = 'recent';
            state.sort = 'recent';
            clearFilters();
            statusEl.textContent = response.image_processed
                ? name + ' was saved with its clothing cutout.'
                : name + ' was added with the original photo. ' + photoFallbackNote;
        } catch (error) {
            if (error.status === 401 || error.status === 403) {
                window.location.assign('/login?next=%2Ffitaura%2Fpages%2Fapp%2Fcloset.html');
                return;
            }
            showPhotoError(error.message);
        } finally {
            submitButton.disabled = false;
            submitButton.textContent = 'Add to closet';
        }
    });

    /* ---------- Init ---------- */
    statusEl.textContent = 'Loading your closet…';
    Promise.all([api('/api/user/clothing-items'), api('/api/user/profile')]).then(function (results) {
        ITEMS = results[0].items || [];
        renderUser(results[1].user || {});
        window.FitauraWardrobe.setServerItems(ITEMS);
        renderColorChips();
        updateCount();
        render();
    }).catch(function (error) {
        if (error.status === 401 || error.status === 403) {
            window.location.assign('/login?next=%2Ffitaura%2Fpages%2Fapp%2Fcloset.html');
            return;
        }
        statusEl.textContent = error.message;
        grid.hidden = true;
    });
})();
