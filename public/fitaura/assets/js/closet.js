/* FITAURA closet page backed by Laravel. */
(function () {
    'use strict';

    var ITEMS = [];
    var editingId = null;
    var saving = false;
    var photoLoading = false;
    var loadingFocus = null;
    var photoGeneration = 0;
    var prepareEnabled = document.getElementById('prepare-photo');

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
        var data = await response.json().catch(function () {
            throw new Error('The server returned an unreadable response. Reload your closet before trying again.');
        });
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
            Sweaters: 'upper',
            Jackets: 'upper',
            Pants: 'lower'
        };
        var label = labels[category];
        if (!label) throw new Error('This free clothing model supports tops, sweaters, jackets, and pants.');

        if (!clothingModelClientPromise) {
            clothingModelClientPromise = import('https://cdn.jsdelivr.net/npm/@gradio/client@2.8.0/dist/index.min.js')
                .then(function (module) {
                    return module.Client.connect('tryonlabs/tryon-cloth-segmentation').then(function (client) {
                        return { client: client, handleFile: module.handle_file };
                    });
                }).catch(function (error) {
                    clothingModelClientPromise = null;
                    throw error;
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
        var source = document.createElement('canvas');
        source.width = image.width;
        source.height = image.height;
        var sourceContext = source.getContext('2d', { willReadFrequently: true });
        sourceContext.drawImage(image, 0, 0);
        var pixels = sourceContext.getImageData(0, 0, source.width, source.height).data;
        var transparentPixels = 0, sampledPixels = 0;
        for (var alphaIndex = 3; alphaIndex < pixels.length; alphaIndex += 16) {
            sampledPixels++;
            if (pixels[alphaIndex] < 245) transparentPixels++;
        }
        var hasTransparentBackground = transparentPixels / sampledPixels > 0.005;

        // Crop around the clothing itself so blank space in a model cutout
        // does not leave the item looking small or off-center in the catalog tile.
        var borderSamples = [[], [], []];
        var edgeStep = Math.max(1, Math.floor(Math.min(source.width, source.height) / 100));
        function sampleBackground(x, y) {
            var index = (y * source.width + x) * 4;
            if (pixels[index + 3] < 180) return;
            borderSamples[0].push(pixels[index]);
            borderSamples[1].push(pixels[index + 1]);
            borderSamples[2].push(pixels[index + 2]);
        }
        for (var edge = 0; edge < source.width; edge += edgeStep) {
            sampleBackground(edge, 0);
            sampleBackground(edge, source.height - 1);
        }
        for (var side = 0; side < source.height; side += edgeStep) {
            sampleBackground(0, side);
            sampleBackground(source.width - 1, side);
        }
        function median(values) {
            values.sort(function (a, b) { return a - b; });
            return values.length ? values[Math.floor(values.length / 2)] : 255;
        }
        var background = borderSamples.map(median);
        var minX = source.width, minY = source.height, maxX = -1, maxY = -1;
        for (var y = 0; y < source.height; y += 2) {
            for (var x = 0; x < source.width; x += 2) {
                var index = (y * source.width + x) * 4;
                if (pixels[index + 3] < 24) continue;
                if (!hasTransparentBackground) {
                    var dr = pixels[index] - background[0];
                    var dg = pixels[index + 1] - background[1];
                    var db = pixels[index + 2] - background[2];
                    if (dr * dr + dg * dg + db * db < 28 * 28) continue;
                }
                minX = Math.min(minX, x);
                minY = Math.min(minY, y);
                maxX = Math.max(maxX, x);
                maxY = Math.max(maxY, y);
            }
        }

        var cropX = 0, cropY = 0, cropWidth = source.width, cropHeight = source.height;
        if (maxX >= minX && maxY >= minY) {
            var padX = Math.max(8, Math.round((maxX - minX) * 0.07));
            var padY = Math.max(8, Math.round((maxY - minY) * 0.07));
            cropX = Math.max(0, minX - padX);
            cropY = Math.max(0, minY - padY);
            cropWidth = Math.min(source.width, maxX + padX + 1) - cropX;
            cropHeight = Math.min(source.height, maxY + padY + 1) - cropY;
        }

        var canvas = document.createElement('canvas');
        canvas.width = 1024;
        canvas.height = 1024;
        var context = canvas.getContext('2d');
        context.fillStyle = '#f2f2f0';
        context.fillRect(0, 0, canvas.width, canvas.height);
        var scale = Math.min(860 / cropWidth, 860 / cropHeight);
        var width = cropWidth * scale;
        var height = cropHeight * scale;
        context.filter = 'contrast(1.05) saturate(1.02)';
        context.drawImage(source, cropX, cropY, cropWidth, cropHeight,
            (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);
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
        btn.setAttribute('aria-label', (saved ? 'Unsave ' : 'Save ') + item.name);
        btn.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#icon-heart"/></svg>';
        media.appendChild(btn);

        li.appendChild(media);
        li.appendChild(el('span', 'piece__name', item.name));
        li.appendChild(el('span', 'piece__meta', item.category + (item.color ? ' · ' + item.color : '')));
        li.appendChild(el('span', 'piece__worn', 'Worn ' + item.worn + (item.worn === 1 ? ' time' : ' times')));
        var edit = el('button', 'piece__edit', 'Edit item');
        edit.type = 'button';
        edit.setAttribute('data-edit-id', item.id);
        edit.setAttribute('aria-label', 'Edit ' + item.name);
        li.appendChild(edit);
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
            ? (ITEMS.length ? 'No items match your filters.' : 'Add your first wardrobe item to get started.')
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
            chip.setAttribute('aria-pressed', String(state.colors.indexOf(color) !== -1));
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
        var edit = e.target.closest('[data-edit-id]');
        if (edit) {
            var selected = ITEMS.find(function (item) { return String(item.id) === edit.getAttribute('data-edit-id'); });
            if (selected) openModal(selected);
            return;
        }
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
            btn.setAttribute('aria-label', (item.is_favorite ? 'Unsave ' : 'Save ') + item.name);
            window.FitauraWardrobe.setServerItems(ITEMS);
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
    var photoProcessingPromise = null;
    var processingFile = null;
    var processingCategory = '';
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

    function showPreview(source) {
        var old = preview.getAttribute('src') || '';
        if (old.indexOf('blob:') === 0) URL.revokeObjectURL(old);
        preview.src = source;
    }

    function syncModalLoading() {
        var busy = photoLoading || saving;
        var overlay = $('modal-loading');
        var wasBusy = overlay.open;
        $('modal-loading-message').textContent = photoLoading ? 'Preparing your photo…' : 'Saving your item…';
        modal.classList.toggle('is-loading', busy);
        addForm.setAttribute('aria-busy', String(busy));
        if (busy && !wasBusy) {
            loadingFocus = document.activeElement;
            overlay.showModal();
            $('modal-loading-card').focus();
        }
        addForm.inert = busy;
        if (!busy && wasBusy) {
            overlay.close();
            if (modal.open && loadingFocus && addForm.contains(loadingFocus) && !loadingFocus.disabled) {
                loadingFocus.focus();
            }
        }
    }

    function setPhotoLoading(active) {
        photoLoading = active;
        $('dz-sub').classList.toggle('is-loading', active);
        dropzone.setAttribute('aria-busy', String(active));
        syncModalLoading();
    }

    function resetPhoto() {
        setPhotoLoading(false);
        var source = preview.getAttribute('src') || '';
        if (source.indexOf('blob:') === 0) URL.revokeObjectURL(source);
        photoGeneration++;
        pickedPhoto = null;
        processedPhoto = null;
        photoProcessingPromise = null;
        processingFile = null;
        processingCategory = '';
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

    function openModal(item) {
        resetForm();
        editingId = item && item.id ? item.id : null;
        $('add-title').textContent = editingId ? 'Edit wardrobe item' : 'Add a wardrobe item';
        submitButton.textContent = editingId ? 'Save changes' : 'Add to closet';
        if (editingId) {
            nameInput.value = item.name;
            categorySelect.value = item.category;
            colorInput.value = item.color || '';
            if (item.img) { preview.src = item.img; preview.hidden = false; dropzone.classList.add('has-photo'); }
            $('dz-title').textContent = 'Keep or replace this photo';
            $('dz-sub').textContent = 'Choose a new photo only if you want to replace the current one.';
        }
        if (typeof modal.showModal === 'function') modal.showModal();
        else modal.setAttribute('open', '');
        nameInput.focus();
    }

    function closeModal() {
        if (saving || photoLoading) return;
        setPhotoLoading(false);
        photoGeneration++;
        if (typeof modal.close === 'function') modal.close();
        else modal.removeAttribute('open');
        $('add-item-btn').focus();
    }

    // Keep the original upload intact so future AI processing has the best source.
    function processPhoto(file) {
        if (saving || photoLoading) return;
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
        showPreview(URL.createObjectURL(file));
        preview.hidden = false;
        dropzone.classList.add('has-photo');
        $('dz-title').textContent = file.name;
        $('dz-sub').textContent = 'Choose a category to prepare a centered catalog photo before saving.';
        $('photo-pick').textContent = 'Change photo';
        photoProgress.hidden = false;
        photoProgress.textContent = 'Choose a category to prepare the clothing cutout.';
        startPhotoPreparation();
    }

    function startPhotoPreparation() {
        if (!pickedPhoto || !categorySelect.value) {
            setPhotoLoading(false);
            photoGeneration++;
            processedPhoto = null;
            photoProcessingPromise = null;
            processingFile = null;
            if (pickedPhoto) showPreview(URL.createObjectURL(pickedPhoto));
            return Promise.resolve(null);
        }
        if (!prepareEnabled.checked) {
            setPhotoLoading(false);
            photoGeneration++;
            processedPhoto = null;
            photoProcessingPromise = null;
            processingFile = null;
            $('dz-sub').textContent = 'The original photo will be saved.';
            photoProgress.hidden = false;
            photoProgress.textContent = 'The original photo will be saved without AI processing.';
            showPreview(URL.createObjectURL(pickedPhoto));
            return Promise.resolve(null);
        }

        var file = pickedPhoto;
        var category = categorySelect.value;
        var supportedCategory = ['Tops', 'Sweaters', 'Jackets', 'Pants'].indexOf(category) !== -1;
        if (!supportedCategory) {
            setPhotoLoading(false);
            photoGeneration++;
            showPreview(URL.createObjectURL(file));
            processedPhoto = null;
            photoProcessingPromise = null;
            processingFile = null;
            processingCategory = '';
            photoProgress.hidden = false;
            photoProgress.textContent = 'Free garment cutouts currently support tops, sweaters, jackets, and pants.';
            $('dz-sub').textContent = 'This category will be saved with the original photo.';
            return Promise.resolve(null);
        }

        if (processedPhoto && processingFile === file && processingCategory === category) {
            return Promise.resolve(processedPhoto);
        }
        if (photoProcessingPromise && processingFile === file && processingCategory === category) {
            return photoProcessingPromise;
        }

        processedPhoto = null;
        processingFile = file;
        processingCategory = category;
        var existingPreview = preview.getAttribute('src') || '';
        if (existingPreview.indexOf('blob:') === 0) URL.revokeObjectURL(existingPreview);
        showPreview(URL.createObjectURL(file));
        photoProgress.hidden = false;
        photoProgress.textContent = 'Centering the garment and preparing its catalog background…';
        $('dz-sub').textContent = 'Preparing a centered clothing photo…';

        setPhotoLoading(true);
        var generation = ++photoGeneration;
        var timeout;
        var deadline = new Promise(function (_, reject) {
            timeout = window.setTimeout(function () { reject(new Error('Photo processing timed out.')); }, 30000);
        });
        var job = Promise.race([preparePhoto(file, category), deadline]).then(function (result) {
            if (generation !== photoGeneration) return null;
            setPhotoLoading(false);
            processedPhoto = result;
            var oldPreview = preview.getAttribute('src') || '';
            if (oldPreview.indexOf('blob:') === 0) URL.revokeObjectURL(oldPreview);
            showPreview(URL.createObjectURL(processedPhoto));
            $('dz-sub').textContent = 'Centered cutout ready · Original saved too';
            photoProgress.textContent = 'Review the centered result, then add the item.';
            return result;
        }).catch(function (error) {
            if (generation === photoGeneration) {
                setPhotoLoading(false);
                processedPhoto = null;
                $('dz-sub').textContent = 'AI cutout unavailable; the original will be saved.';
                photoProgress.textContent = 'The free model may be busy. You can still add the original photo.';
                console.warn('Free clothing model unavailable; continuing with the original photo.', error);
            }
            return null;
        }).then(function (result) {
            window.clearTimeout(timeout);
            if (photoProcessingPromise === job) photoProcessingPromise = null;
            return result;
        });
        photoProcessingPromise = job;
        return job;
    }

    $('modal-loading').addEventListener('cancel', function (event) { event.preventDefault(); });
    $('add-item-btn').addEventListener('click', function () { openModal(); });
    prepareEnabled.addEventListener('change', startPhotoPreparation);
    modal.addEventListener('cancel', function (e) { if (saving || photoLoading) e.preventDefault(); else { photoGeneration++; setPhotoLoading(false); } });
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
    categorySelect.addEventListener('change', function () {
        setFieldError(categorySelect, 'category-error', false);
        startPhotoPreparation();
    });

    addForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        if (saving || photoLoading) return;

        var name = nameInput.value.trim();
        var category = categorySelect.value;
        var badName = !name;
        var badCategory = !category;

        setFieldError(nameInput, 'name-error', badName);
        setFieldError(categorySelect, 'category-error', badCategory);

        if (badName) { nameInput.focus(); return; }
        if (badCategory) { categorySelect.focus(); return; }
        if (!pickedPhoto && !editingId) {
            showPhotoError('Please choose a photo for this item.');
            $('photo-pick').focus();
            return;
        }

        var body = new FormData();
        body.append('name', name);
        body.append('category', category);
        if (colorInput.value.trim()) body.append('color', colorInput.value.trim());
        if (pickedPhoto) body.append('image', pickedPhoto, pickedPhoto.name || 'closet-item.jpg');
        if (editingId) body.append('_method', 'PUT');
        saving = true;
        syncModalLoading();
        addForm.querySelectorAll('input, select, button').forEach(function (node) { node.disabled = true; });
        submitButton.disabled = true;
        submitButton.textContent = 'Saving item…';
        showPhotoError('');
        try {
            var supportedCategory = ['Tops', 'Sweaters', 'Jackets', 'Pants'].indexOf(category) !== -1;
            var photoFallbackNote = supportedCategory
                ? 'The free image model is busy. The original photo was saved.'
                : 'Free cutouts currently support tops, sweaters, jackets, and pants. The original photo was saved.';
            if (pickedPhoto && supportedCategory && prepareEnabled.checked) {
                submitButton.textContent = 'Preparing photo…';
                photoProgress.hidden = false;
                photoProgress.textContent = 'Finishing the centered catalog photo…';
                try {
                    processedPhoto = await startPhotoPreparation();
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
            var response = await api('/api/user/clothing-items' + (editingId ? '/' + encodeURIComponent(editingId) : ''), { method: 'POST', formData: body });
            if (!response.item || !response.item.id) throw new Error('The server did not confirm the saved item. Reload your closet before trying again.');
            if (editingId) ITEMS = ITEMS.map(function (item) { return String(item.id) === String(editingId) ? response.item : item; });
            else ITEMS.push(response.item);
            window.FitauraWardrobe.setServerItems(ITEMS);
            saving = false;
            syncModalLoading();
            renderColorChips();
            updateCount();
            closeModal();
            sortSelect.value = 'recent';
            state.sort = 'recent';
            clearFilters();
            statusEl.textContent = editingId ? name + ' was updated.' : !prepareEnabled.checked ? name + ' was saved with the original photo.' : response.image_processed
                ? name + ' was saved with its clothing cutout.'
                : name + ' was added with the original photo. ' + photoFallbackNote;
        } catch (error) {
            if (error.status === 401 || error.status === 403) {
                window.location.assign('/login?next=%2Ffitaura%2Fpages%2Fapp%2Fcloset.html');
                return;
            }
            showPhotoError(error.message);
        } finally {
            saving = false;
            syncModalLoading();
            addForm.querySelectorAll('input, select, button').forEach(function (node) { node.disabled = false; });
            submitButton.textContent = editingId ? 'Save changes' : 'Add to closet';
        }
    });

    /* ---------- Init ---------- */
    function loadCloset() {
    $('retry-load').hidden = true;
    statusEl.textContent = 'Loading your closet…';
    Promise.all([api('/api/user/clothing-items'), api('/api/user/profile')]).then(function (results) {
        ITEMS = results[0].items || [];
        renderUser(results[1].user || {});
        window.FitauraWardrobe.setServerItems(ITEMS);
        renderColorChips();
        updateCount();
        render();
        $('add-item-btn').disabled = false;
        var editId = new URLSearchParams(window.location.search).get('edit');
        var editItem = ITEMS.find(function (item) { return String(item.id) === editId; });
        if (editItem) openModal(editItem);
    }).catch(function (error) {
        if (error.status === 401 || error.status === 403) {
            window.location.assign('/login?next=%2Ffitaura%2Fpages%2Fapp%2Fcloset.html');
            return;
        }
        statusEl.textContent = error.message;
        grid.hidden = true;
        $('closet-count').textContent = 'Closet unavailable';
        $('retry-load').hidden = false;
    });
    }
    $('retry-load').addEventListener('click', loadCloset);
    loadCloset();
})();
