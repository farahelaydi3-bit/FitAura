@extends('layouts.admin')

@section('title', 'Categories')

@section('content')
    <header class="admin-topbar category-page__header">
        <div>
            <span class="eyebrow">FITAURA · ADMIN</span>
            <h1>Categories</h1>
            <p>Organize the clothing categories available in FITAURA.</p>
        </div>
        <button type="button" class="btn btn--primary category-add-button" id="open-category-modal">
            <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>
            <span>Add category</span>
        </button>
    </header>

    <section class="admin-panel category-panel" aria-labelledby="categories-heading">
        <div class="admin-panel__head">
            <div>
                <span class="eyebrow">Your library</span>
                <h2 id="categories-heading">All categories</h2>
                <p>Manage names and URL slugs for your catalog.</p>
            </div>
        </div>

        <p id="category-page-message" class="category-page-message" role="status" hidden></p>
        <div id="categories-list" class="category-grid" aria-live="polite">
            <div class="category-loading">Loading categories…</div>
        </div>
        <nav id="categories-pagination" class="category-pagination" aria-label="Categories pagination" hidden></nav>
    </section>

    <div class="category-modal" id="category-modal" hidden>
        <button type="button" class="category-modal__backdrop" data-close-category-modal aria-label="Close dialog"></button>
        <section class="category-modal__dialog" role="dialog" aria-modal="true" aria-labelledby="category-modal-title">
            <button type="button" class="category-modal__close" data-close-category-modal aria-label="Close dialog">
                <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="m6 6 12 12M18 6 6 18"/></svg>
            </button>

            <span class="eyebrow">CATEGORY DETAILS</span>
            <h2 id="category-modal-title">Create category</h2>
            <p class="category-modal__intro" id="category-modal-intro">Add a new category. Its URL slug will be generated automatically.</p>

            <form class="category-form" id="category-form">
                <label for="category-name">Category name
                    <input id="category-name" type="text" name="name" placeholder="For example: Dresses" maxlength="200" required>
                </label>

                <label for="category-image-path">Category image path or URL
                    <input id="category-image-path" type="text" name="image_path" maxlength="255" placeholder="/fitaura/assets/images/item-ivory-shirt.jpg">
                    <small>Use an image from the FITAURA assets or a direct image URL.</small>
                </label>

                <label for="category-slug" id="category-slug-field" hidden>URL slug
                    <input id="category-slug" type="text" name="slug" maxlength="200" disabled>
                    <small>You can change this slug while editing.</small>
                </label>

                <p id="category-message" class="category-form__message" role="alert" hidden></p>

                <div class="category-form__actions">
                    <button type="button" class="btn btn--outline" data-close-category-modal>Cancel</button>
                    <button type="submit" class="btn btn--primary" id="category-submit-button">Create category</button>
                </div>
            </form>
        </section>
    </div>
    <div class="category-modal" id="category-delete-modal" hidden>
        <button type="button" class="category-modal__backdrop" data-close-delete-modal aria-label="Close dialog"></button>
        <section class="category-modal__dialog category-delete-dialog" role="dialog" aria-modal="true" aria-labelledby="category-delete-title">
            <button type="button" class="category-modal__close" data-close-delete-modal aria-label="Close dialog">
                <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="m6 6 12 12M18 6 6 18"/></svg>
            </button>
            <span class="category-delete-dialog__icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6"/></svg>
            </span>
            <span class="eyebrow">REMOVE CATEGORY</span>
            <h2 id="category-delete-title">Delete category?</h2>
            <p class="category-modal__intro" id="category-delete-text">This category will be removed from your catalog.</p>
            <p class="category-delete-dialog__note">If clothing items use this category, deletion will be blocked.</p>
            <p id="category-delete-message" class="category-delete-dialog__message" role="alert" hidden></p>
            <div class="category-delete-dialog__actions">
                <button type="button" class="btn btn--outline" data-close-delete-modal>Cancel</button>
                <button type="button" class="btn category-delete-dialog__confirm" id="confirm-category-delete">Delete category</button>
            </div>
        </section>
    </div>

@endsection

@push('scripts')
    <script src="{{ asset('assets/js/admin-categories.js') }}?v={{ filemtime(public_path('assets/js/admin-categories.js')) }}" defer></script>
@endpush
