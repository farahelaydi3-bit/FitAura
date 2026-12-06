(function () {
    'use strict';

    var list = document.getElementById('categories-list');
    var modal = document.getElementById('category-modal');
    var form = document.getElementById('category-form');
    if (!list || !modal || !form) return;

    var nameInput = document.getElementById('category-name');
    var imagePathInput = document.getElementById('category-image-path');
    var slugInput = document.getElementById('category-slug');
    var slugField = document.getElementById('category-slug-field');
    var message = document.getElementById('category-message');
    var pageMessage = document.getElementById('category-page-message');
    var title = document.getElementById('category-modal-title');
    var intro = document.getElementById('category-modal-intro');
    var submitButton = document.getElementById('category-submit-button');
    var addButton = document.getElementById('open-category-modal');
    var deleteModal = document.getElementById('category-delete-modal');
    var deleteText = document.getElementById('category-delete-text');
    var deleteMessage = document.getElementById('category-delete-message');
    var confirmDeleteButton = document.getElementById('confirm-category-delete');
    var pendingDeleteCategory = null;
    var deleteReturnFocus = null;

    function csrfToken() {
        var cookie = document.cookie.split('; ').find(function (part) {
            return part.indexOf('XSRF-TOKEN=') === 0;
        });
        return cookie ? decodeURIComponent(cookie.substring('XSRF-TOKEN='.length)) : '';
    }

    function apiRequest(url, options) {
        options = options || {};
        options.credentials = 'same-origin';
        options.headers = Object.assign({
            Accept: 'application/json',
            'Content-Type': 'application/json',
            'X-XSRF-TOKEN': csrfToken()
        }, options.headers || {});

        return fetch(url, options).then(function (response) {
            return response.text().then(function (text) {
                var data = {};
                try { data = text ? JSON.parse(text) : {}; } catch (error) { data = {}; }
                if (!response.ok) {
                    var validationMessage = data.errors ? Object.values(data.errors).flat()[0] : null;
                    throw new Error(validationMessage || data.message || 'The request could not be completed.');
                }
                return data;
            });
        });
    }

    function showPageMessage(text, type) {
        pageMessage.textContent = text;
        pageMessage.className = 'category-page-message category-page-message--' + (type || 'error');
        pageMessage.hidden = !text;
    }

    function loadCategories(page) {
        page = page || 1;
        list.replaceChildren();
        var loading = document.createElement('div');
        loading.className = 'category-loading';
        loading.textContent = 'Loading categories…';
        list.append(loading);

        apiRequest('/api/admin/categories?page=' + page, { method: 'GET' })
            .then(function (data) {
                var pagination = data.categories;
                renderCategories(pagination.data || []);
                renderPagination(pagination);
            })
            .catch(function (error) {
                list.replaceChildren();
                var empty = document.createElement('div');
                empty.className = 'category-empty';
                empty.textContent = error.message;
                list.append(empty);
                var controls = document.getElementById('categories-pagination');
                if (controls) controls.hidden = true;
            });
    }

    function renderPagination(pagination) {
        var controls = document.getElementById('categories-pagination');
        if (!controls) return;
        controls.replaceChildren();

        if (!pagination || pagination.last_page <= 1) {
            controls.hidden = true;
            return;
        }

        controls.hidden = false;
        var previous = document.createElement('button');
        previous.type = 'button';
        previous.className = 'category-pagination__button';
        previous.textContent = 'Previous';
        previous.disabled = pagination.current_page <= 1;
        previous.setAttribute('aria-label', 'Go to previous page');
        previous.addEventListener('click', function () {
            loadCategories(pagination.current_page - 1);
        });

        var status = document.createElement('span');
        status.className = 'category-pagination__status';
        status.textContent = 'Page ' + pagination.current_page + ' of ' + pagination.last_page;
        status.setAttribute('aria-live', 'polite');

        var next = document.createElement('button');
        next.type = 'button';
        next.className = 'category-pagination__button';
        next.textContent = 'Next';
        next.disabled = pagination.current_page >= pagination.last_page;
        next.setAttribute('aria-label', 'Go to next page');
        next.addEventListener('click', function () {
            loadCategories(pagination.current_page + 1);
        });

        controls.append(previous, status, next);
    }

    function makeIcon(pathData) {
        var icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        icon.setAttribute('viewBox', '0 0 24 24');
        icon.setAttribute('fill', 'none');
        icon.setAttribute('stroke', 'currentColor');
        icon.setAttribute('stroke-width', '1.7');
        icon.setAttribute('stroke-linecap', 'round');
        icon.setAttribute('stroke-linejoin', 'round');
        icon.setAttribute('aria-hidden', 'true');
        var path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', pathData);
        icon.append(path);
        return icon;
    }

    function renderCategories(categories) {
        list.replaceChildren();
        if (categories.length === 0) {
            var empty = document.createElement('div');
            empty.className = 'category-empty';
            var emptyIcon = document.createElement('span');
            emptyIcon.className = 'category-empty__sparkle';
            emptyIcon.textContent = '✳';
            var emptyTitle = document.createElement('strong');
            emptyTitle.textContent = 'No categories yet';
            var emptyText = document.createElement('span');
            emptyText.textContent = 'Create your first category to organize clothing items.';
            empty.append(emptyIcon, emptyTitle, emptyText);
            list.append(empty);
            return;
        }

        categories.forEach(function (category) {
            var card = document.createElement('article');
            card.className = 'category-card';

            var top = document.createElement('div');
            top.className = 'category-card__top';
            var iconWrap = document.createElement('span');
            iconWrap.className = 'category-card__icon';
            if (category.image_path) {
                iconWrap.classList.add('category-card__icon--image');
                var image = document.createElement('img');
                image.src = category.image_path;
                image.alt = category.name;
                image.loading = 'lazy';
                image.onerror = function () { image.remove(); iconWrap.classList.remove('category-card__icon--image'); iconWrap.append(makeIcon('M4 7.5 12 4l8 3.5-2 3.5H6L4 7.5ZM6 11v9h12v-9M9 20v-5h6v5')); };
                iconWrap.append(image);
            } else {
                iconWrap.append(makeIcon('M4 7.5 12 4l8 3.5-2 3.5H6L4 7.5ZM6 11v9h12v-9M9 20v-5h6v5'));
            }
            var actions = document.createElement('div');
            actions.className = 'category-card__actions';

            var editButton = document.createElement('button');
            editButton.type = 'button';
            editButton.className = 'category-icon-button category-icon-button--edit';
            editButton.setAttribute('aria-label', 'Edit ' + category.name);
            editButton.title = 'Edit category';
            editButton.append(makeIcon('M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z'));
            editButton.addEventListener('click', function () { openEditModal(category); });

            var deleteButton = document.createElement('button');
            deleteButton.type = 'button';
            deleteButton.className = 'category-icon-button category-icon-button--delete';
            deleteButton.setAttribute('aria-label', 'Delete ' + category.name);
            deleteButton.title = 'Delete category';
            deleteButton.append(makeIcon('M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6'));
            deleteButton.addEventListener('click', function () { deleteCategory(category); });
            actions.append(editButton, deleteButton);
            top.append(iconWrap, actions);

            var name = document.createElement('h3');
            name.className = 'category-card__name';
            name.textContent = category.name;
            var slug = document.createElement('p');
            slug.className = 'category-card__slug';
            slug.textContent = '/' + category.slug;
            card.append(top, name, slug);
            list.append(card);
        });
    }

    function openCreateModal() {
        form.reset();
        delete form.dataset.categoryId;
        slugInput.disabled = true;
        slugInput.required = false;
        slugField.hidden = true;
        title.textContent = 'Create category';
        intro.textContent = 'Add a new category. Its URL slug will be generated automatically.';
        submitButton.textContent = 'Create category';
        message.hidden = true;
        message.textContent = '';
        modal.hidden = false;
        nameInput.focus();
    }

    function openEditModal(category) {
        form.reset();
        form.dataset.categoryId = category.id;
        nameInput.value = category.name;
        imagePathInput.value = category.image_path || '';
        slugInput.value = category.slug;
        slugInput.disabled = false;
        slugInput.required = true;
        slugField.hidden = false;
        title.textContent = 'Edit category';
        intro.textContent = 'Update the category name or change its URL slug.';
        submitButton.textContent = 'Save changes';
        message.hidden = true;
        message.textContent = '';
        modal.hidden = false;
        nameInput.focus();
    }

    function closeModal() {
        modal.hidden = true;
        form.reset();
        delete form.dataset.categoryId;
        slugInput.disabled = true;
        slugInput.required = false;
        slugField.hidden = true;
        message.hidden = true;
        if (addButton) addButton.focus();
    }

    function closeDeleteModal(restoreFocus) {
        deleteModal.hidden = true;
        pendingDeleteCategory = null;
        deleteMessage.hidden = true;
        deleteMessage.textContent = '';
        confirmDeleteButton.disabled = false;
        if (restoreFocus && deleteReturnFocus) deleteReturnFocus.focus();
    }

    function deleteCategory(category) {
        pendingDeleteCategory = category;
        deleteReturnFocus = document.activeElement;
        deleteText.textContent = 'Are you sure you want to delete “' + category.name + '”? This action cannot be undone.';
        deleteMessage.hidden = true;
        deleteMessage.textContent = '';
        deleteModal.hidden = false;
        confirmDeleteButton.focus();
    }

    confirmDeleteButton.addEventListener('click', function () {
        if (!pendingDeleteCategory) return;
        var category = pendingDeleteCategory;
        confirmDeleteButton.disabled = true;

        apiRequest('/api/admin/categories/' + category.id, { method: 'DELETE' })
            .then(function (data) {
                closeDeleteModal(false);
                showPageMessage(data.message || 'Category deleted successfully.', 'success');
                loadCategories();
            })
            .catch(function (error) {
                deleteMessage.textContent = error.message;
                deleteMessage.hidden = false;
                confirmDeleteButton.disabled = false;
            });
    });

    addButton.addEventListener('click', openCreateModal);
    modal.querySelectorAll('[data-close-category-modal]').forEach(function (button) {
        button.addEventListener('click', closeModal);
    });
    deleteModal.querySelectorAll('[data-close-delete-modal]').forEach(function (button) {
        button.addEventListener('click', function () { closeDeleteModal(true); });
    });
    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && !deleteModal.hidden) closeDeleteModal(true);
        else if (event.key === 'Escape' && !modal.hidden) closeModal();
    });

    form.addEventListener('submit', function (event) {
        event.preventDefault();
        message.hidden = true;
        var categoryId = form.dataset.categoryId;
        var isEditing = Boolean(categoryId);
        var payload = { name: nameInput.value.trim(), image_path: imagePathInput.value.trim() || null };
        if (isEditing) payload.slug = slugInput.value.trim();

        submitButton.disabled = true;
        apiRequest(isEditing ? '/api/admin/categories/' + categoryId : '/api/admin/categories', {
            method: isEditing ? 'PUT' : 'POST',
            body: JSON.stringify(payload)
        })
            .then(function (data) {
                closeModal();
                showPageMessage(data.message || 'Category saved successfully.', 'success');
                loadCategories();
            })
            .catch(function (error) {
                message.textContent = error.message;
                message.hidden = false;
            })
            .finally(function () {
                submitButton.disabled = false;
            });
    });

    loadCategories();
})();
