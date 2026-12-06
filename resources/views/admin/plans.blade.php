@extends('layouts.admin')

@section('title', 'Plans')

@section('content')
    <header class="admin-topbar category-page__header">
        <div>
            <span class="eyebrow">FITAURA · ADMIN</span>
            <h1>Plans</h1>
            <p>Manage subscription pricing and plan limits.</p>
        </div>
        <button type="button" class="btn btn--primary category-add-button" id="open-plan-modal">
            <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>
            <span>Add plan</span>
        </button>
    </header>

    <section class="admin-panel category-panel" aria-labelledby="plans-heading">
        <div class="admin-panel__head">
            <div>
                <span class="eyebrow">Memberships</span>
                <h2 id="plans-heading">Subscription plans</h2>
                <p>Prices, limits, and availability for your users.</p>
            </div>
        </div>
        <p id="plan-page-message" class="category-page-message" role="status" hidden></p>
        <div id="plans-list" class="plan-grid" aria-live="polite">
            <div class="category-loading">Loading plans…</div>
        </div>
        <nav id="plans-pagination" class="category-pagination" aria-label="Plans pagination" hidden></nav>
    </section>

    <div class="category-modal" id="plan-modal" hidden>
        <button type="button" class="category-modal__backdrop" data-close-plan-modal aria-label="Close dialog"></button>
        <section class="category-modal__dialog plan-modal__dialog" role="dialog" aria-modal="true" aria-labelledby="plan-modal-title">
            <button type="button" class="category-modal__close" data-close-plan-modal aria-label="Close dialog">
                <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="m6 6 12 12M18 6 6 18"/></svg>
            </button>
            <span class="eyebrow">PLAN DETAILS</span>
            <h2 id="plan-modal-title">Create plan</h2>
            <p class="category-modal__intro" id="plan-modal-intro">Set the price, currency, and optional usage limits.</p>

            <form class="plan-form" id="plan-form">
                <label for="plan-name">Plan name
                    <input id="plan-name" type="text" name="name" placeholder="For example: Premium" maxlength="200" required>
                </label>
                <label for="plan-price">Monthly price
                    <input id="plan-price" type="number" name="price_monthly" min="0" step="0.01" placeholder="0.00" required>
                </label>
                <label for="plan-currency">Currency
                    <input id="plan-currency" type="text" name="currency" maxlength="3" minlength="3" placeholder="JOD" required>
                </label>
                <label for="plan-max-items">Maximum clothing items <small>Leave empty for no limit</small>
                    <input id="plan-max-items" type="number" name="max_items" min="1" step="1" placeholder="Unlimited">
                </label>
                <label for="plan-max-outfits">Maximum saved outfits <small>Leave empty for no limit</small>
                    <input id="plan-max-outfits" type="number" name="max_saved_outfits" min="1" step="1" placeholder="Unlimited">
                </label>
                <label for="plan-active">Status
                    <select id="plan-active" name="is_active" required>
                        <option value="1">Active</option>
                        <option value="0">Inactive</option>
                    </select>
                </label>
                <label for="plan-slug" id="plan-slug-field" hidden>URL slug
                    <input id="plan-slug" type="text" name="slug" maxlength="200" disabled>
                    <small>You can edit the generated slug while editing.</small>
                </label>
                <p id="plan-form-message" class="category-form__message" role="alert" hidden></p>
                <div class="category-form__actions">
                    <button type="button" class="btn btn--outline" data-close-plan-modal>Cancel</button>
                    <button type="submit" class="btn btn--primary" id="plan-submit-button">Create plan</button>
                </div>
            </form>
        </section>
    </div>

    <div class="category-modal" id="plan-delete-modal" hidden>
        <button type="button" class="category-modal__backdrop" data-close-plan-delete aria-label="Close dialog"></button>
        <section class="category-modal__dialog category-delete-dialog" role="dialog" aria-modal="true" aria-labelledby="plan-delete-title">
            <button type="button" class="category-modal__close" data-close-plan-delete aria-label="Close dialog">
                <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="m6 6 12 12M18 6 6 18"/></svg>
            </button>
            <span class="category-delete-dialog__icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6"/></svg>
            </span>
            <span class="eyebrow">REMOVE PLAN</span>
            <h2 id="plan-delete-title">Delete plan?</h2>
            <p id="plan-delete-text" class="category-modal__intro"></p>
            <p class="category-delete-dialog__note">Plans linked to subscriptions cannot be deleted. You can deactivate them instead.</p>
            <p id="plan-delete-message" class="category-delete-dialog__message" role="alert" hidden></p>
            <div class="category-delete-dialog__actions">
                <button type="button" class="btn btn--outline" data-close-plan-delete>Cancel</button>
                <button type="button" class="btn category-delete-dialog__confirm" id="confirm-plan-delete">Delete plan</button>
            </div>
        </section>
    </div>
@endsection

@push('scripts')
    <script src="{{ asset('assets/js/admin-plans.js') }}?v={{ filemtime(public_path('assets/js/admin-plans.js')) }}" defer></script>
@endpush
