(function () {
    'use strict';

    var list = document.getElementById('plans-list');
    var modal = document.getElementById('plan-modal');
    var form = document.getElementById('plan-form');
    if (!list || !modal || !form) return;

    var nameInput = document.getElementById('plan-name');
    var priceInput = document.getElementById('plan-price');
    var currencyInput = document.getElementById('plan-currency');
    var maxItemsInput = document.getElementById('plan-max-items');
    var maxOutfitsInput = document.getElementById('plan-max-outfits');
    var activeInput = document.getElementById('plan-active');
    var slugInput = document.getElementById('plan-slug');
    var slugField = document.getElementById('plan-slug-field');
    var formMessage = document.getElementById('plan-form-message');
    var pageMessage = document.getElementById('plan-page-message');
    var modalTitle = document.getElementById('plan-modal-title');
    var modalIntro = document.getElementById('plan-modal-intro');
    var submitButton = document.getElementById('plan-submit-button');
    var addButton = document.getElementById('open-plan-modal');
    var deleteModal = document.getElementById('plan-delete-modal');
    var deleteText = document.getElementById('plan-delete-text');
    var deleteMessage = document.getElementById('plan-delete-message');
    var confirmDeleteButton = document.getElementById('confirm-plan-delete');
    var pendingDeletePlan = null;
    var deleteReturnFocus = null;

    function csrfToken() {
        var cookie = document.cookie.split('; ').find(function (part) { return part.indexOf('XSRF-TOKEN=') === 0; });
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

    function loadPlans(page) {
        page = page || 1;
        list.replaceChildren();
        var loading = document.createElement('div');
        loading.className = 'category-loading';
        loading.textContent = 'Loading plans…';
        list.append(loading);
        apiRequest('/api/admin/plans?page=' + page, { method: 'GET' })
            .then(function (result) {
                var pagination = result.plans;
                renderPlans(pagination.data || []);
                renderPagination(pagination);
            })
            .catch(function (error) {
                list.replaceChildren();
                var empty = document.createElement('div');
                empty.className = 'category-empty';
                empty.textContent = error.message;
                list.append(empty);
                var controls = document.getElementById('plans-pagination');
                if (controls) controls.hidden = true;
            });
    }

    function renderPagination(pagination) {
        var controls = document.getElementById('plans-pagination');
        if (!controls) return;
        controls.replaceChildren();
        if (!pagination || pagination.last_page <= 1) { controls.hidden = true; return; }
        controls.hidden = false;
        var previous = document.createElement('button');
        previous.type = 'button'; previous.className = 'category-pagination__button'; previous.textContent = 'Previous';
        previous.disabled = pagination.current_page <= 1;
        previous.addEventListener('click', function () { loadPlans(pagination.current_page - 1); });
        var status = document.createElement('span');
        status.className = 'category-pagination__status';
        status.textContent = 'Page ' + pagination.current_page + ' of ' + pagination.last_page;
        status.setAttribute('aria-live', 'polite');
        var next = document.createElement('button');
        next.type = 'button'; next.className = 'category-pagination__button'; next.textContent = 'Next';
        next.disabled = pagination.current_page >= pagination.last_page;
        next.addEventListener('click', function () { loadPlans(pagination.current_page + 1); });
        controls.append(previous, status, next);
    }

    function makeIcon(pathData) {
        var icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        icon.setAttribute('viewBox', '0 0 24 24'); icon.setAttribute('fill', 'none');
        icon.setAttribute('stroke', 'currentColor'); icon.setAttribute('stroke-width', '1.7');
        icon.setAttribute('stroke-linecap', 'round'); icon.setAttribute('stroke-linejoin', 'round'); icon.setAttribute('aria-hidden', 'true');
        var path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', pathData); icon.append(path); return icon;
    }

    function renderPlans(plans) {
        list.replaceChildren();
        if (plans.length === 0) {
            var empty = document.createElement('div'); empty.className = 'category-empty';
            var symbol = document.createElement('span'); symbol.className = 'category-empty__sparkle'; symbol.textContent = '✳';
            var heading = document.createElement('strong'); heading.textContent = 'No plans yet';
            var detail = document.createElement('span'); detail.textContent = 'Create your first subscription plan.';
            empty.append(symbol, heading, detail); list.append(empty); return;
        }

        plans.forEach(function (plan) {
            var card = document.createElement('article'); card.className = 'plan-card';
            var top = document.createElement('div'); top.className = 'plan-card__top';
            var icon = document.createElement('span'); icon.className = 'plan-card__icon';
            icon.append(makeIcon('M12 3 14.8 9.2 21 12l-6.2 2.8L12 21l-2.8-6.2L3 12l6.2-2.8Z'));
            var actions = document.createElement('div'); actions.className = 'category-card__actions';
            var edit = document.createElement('button'); edit.type = 'button'; edit.className = 'category-icon-button category-icon-button--edit';
            edit.title = 'Edit plan'; edit.setAttribute('aria-label', 'Edit ' + plan.name);
            edit.append(makeIcon('M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z'));
            edit.addEventListener('click', function () { openEditModal(plan); });
            var remove = document.createElement('button'); remove.type = 'button'; remove.className = 'category-icon-button category-icon-button--delete';
            remove.title = 'Delete plan'; remove.setAttribute('aria-label', 'Delete ' + plan.name);
            remove.append(makeIcon('M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6'));
            remove.addEventListener('click', function () { openDeleteModal(plan); });
            actions.append(edit, remove); top.append(icon, actions);

            var name = document.createElement('h3'); name.className = 'plan-card__name'; name.textContent = plan.name;
            var slug = document.createElement('p'); slug.className = 'plan-card__slug'; slug.textContent = '/' + plan.slug;
            var price = document.createElement('div'); price.className = 'plan-card__price';
            var amount = document.createElement('strong'); amount.textContent = Number(plan.price_monthly).toFixed(2);
            var currency = document.createElement('span'); currency.textContent = plan.currency + ' / month';
            price.append(amount, currency);
            var limits = document.createElement('div'); limits.className = 'plan-card__limits';
            var items = document.createElement('span'); items.textContent = plan.max_items == null ? 'Unlimited clothing items' : plan.max_items + ' clothing items';
            var outfits = document.createElement('span'); outfits.textContent = plan.max_saved_outfits == null ? 'Unlimited saved outfits' : plan.max_saved_outfits + ' saved outfits';
            limits.append(items, outfits);
            var status = document.createElement('span'); status.className = 'plan-status ' + (plan.is_active ? 'plan-status--active' : 'plan-status--inactive');
            status.textContent = plan.is_active ? 'Active' : 'Inactive';
            card.append(top, name, slug, price, limits, status); list.append(card);
        });
    }

    function resetPlanForm() {
        form.reset(); delete form.dataset.planId;
        activeInput.value = '1'; slugInput.disabled = true; slugInput.required = false; slugField.hidden = true;
        formMessage.hidden = true; formMessage.textContent = '';
    }

    function openCreateModal() {
        resetPlanForm();
        modalTitle.textContent = 'Create plan';
        modalIntro.textContent = 'Set the price, currency, and optional usage limits.';
        submitButton.textContent = 'Create plan';
        modal.hidden = false; nameInput.focus();
    }

    function openEditModal(plan) {
        resetPlanForm(); form.dataset.planId = plan.id;
        nameInput.value = plan.name; priceInput.value = plan.price_monthly; currencyInput.value = plan.currency;
        maxItemsInput.value = plan.max_items == null ? '' : plan.max_items;
        maxOutfitsInput.value = plan.max_saved_outfits == null ? '' : plan.max_saved_outfits;
        activeInput.value = plan.is_active ? '1' : '0';
        slugInput.value = plan.slug; slugInput.disabled = false; slugInput.required = true; slugField.hidden = false;
        modalTitle.textContent = 'Edit plan'; modalIntro.textContent = 'Update plan pricing, limits, status, or URL slug.';
        submitButton.textContent = 'Save changes'; modal.hidden = false; nameInput.focus();
    }

    function closeModal() { modal.hidden = true; resetPlanForm(); if (addButton) addButton.focus(); }

    function openDeleteModal(plan) {
        pendingDeletePlan = plan; deleteReturnFocus = document.activeElement;
        deleteText.textContent = 'Are you sure you want to delete “' + plan.name + '”? Plans with subscriptions cannot be deleted.';
        deleteMessage.hidden = true; deleteMessage.textContent = '';
        deleteModal.hidden = false; confirmDeleteButton.focus();
    }

    function closeDeleteModal(restoreFocus) {
        deleteModal.hidden = true; pendingDeletePlan = null;
        deleteMessage.hidden = true; deleteMessage.textContent = '';
        confirmDeleteButton.disabled = false;
        if (restoreFocus && deleteReturnFocus) deleteReturnFocus.focus();
    }

    confirmDeleteButton.addEventListener('click', function () {
        if (!pendingDeletePlan) return;
        var plan = pendingDeletePlan; confirmDeleteButton.disabled = true;
        apiRequest('/api/admin/plans/' + plan.id, { method: 'DELETE' })
            .then(function (data) {
                closeDeleteModal(false); showPageMessage(data.message || 'Plan deleted successfully.', 'success'); loadPlans();
            })
            .catch(function (error) {
                deleteMessage.textContent = error.message; deleteMessage.hidden = false; confirmDeleteButton.disabled = false;
            });
    });

    addButton.addEventListener('click', openCreateModal);
    modal.querySelectorAll('[data-close-plan-modal]').forEach(function (button) { button.addEventListener('click', closeModal); });
    deleteModal.querySelectorAll('[data-close-plan-delete]').forEach(function (button) { button.addEventListener('click', function () { closeDeleteModal(true); }); });
    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && !deleteModal.hidden) closeDeleteModal(true);
        else if (event.key === 'Escape' && !modal.hidden) closeModal();
    });

    form.addEventListener('submit', function (event) {
        event.preventDefault(); formMessage.hidden = true;
        var planId = form.dataset.planId; var isEditing = Boolean(planId);
        var payload = {
            name: nameInput.value.trim(),
            price_monthly: priceInput.value,
            currency: currencyInput.value.trim().toUpperCase(),
            max_items: maxItemsInput.value === '' ? null : Number(maxItemsInput.value),
            max_saved_outfits: maxOutfitsInput.value === '' ? null : Number(maxOutfitsInput.value),
            is_active: activeInput.value === '1'
        };
        if (isEditing) payload.slug = slugInput.value.trim();
        submitButton.disabled = true;
        apiRequest(isEditing ? '/api/admin/plans/' + planId : '/api/admin/plans', {
            method: isEditing ? 'PUT' : 'POST', body: JSON.stringify(payload)
        })
            .then(function (data) {
                closeModal(); showPageMessage(data.message || 'Plan saved successfully.', 'success'); loadPlans();
            })
            .catch(function (error) {
                formMessage.textContent = error.message; formMessage.hidden = false;
            })
            .finally(function () { submitButton.disabled = false; });
    });

    loadPlans();
})();
