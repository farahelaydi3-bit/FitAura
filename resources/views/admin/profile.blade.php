@extends('layouts.admin')
@section('title', 'Admin settings')
@section('content')
<div class="profile-settings-page">
    <header class="profile-settings-head">
        <span class="eyebrow">Account</span>
        <h1>Settings &amp; <span class="accent">preferences.</span></h1>
        <p>Manage your admin profile and workspace appearance.</p>
    </header>

    <div class="profile-settings-layout">
        <nav class="profile-settings-menu" aria-label="Settings sections">
            <button type="button" class="is-active" data-profile-panel="profile" aria-controls="panel-profile" aria-current="true">Profile <span aria-hidden="true">›</span></button>
            <button type="button" data-profile-panel="appearance" aria-controls="panel-appearance">Appearance <span aria-hidden="true">›</span></button>
            <button type="button" data-profile-panel="account" aria-controls="panel-account">Account <span aria-hidden="true">›</span></button>
        </nav>

        <section class="profile-settings-card" aria-label="Administrator settings">
            <p id="profile-page-message" class="category-page-message" role="status" hidden></p>
            <form id="admin-profile-form" class="profile-settings-form">
                <section class="profile-panel" id="panel-profile" aria-labelledby="profile-details-title">
                    <span class="eyebrow">Your account</span>
                    <h2 id="profile-details-title">Profile</h2>
                    <p class="profile-settings-section__intro">Update the details used to identify your admin account.</p>
                    <div class="profile-avatar-row"><span class="profile-avatar" id="profile-initials" aria-hidden="true">FA</span><div><strong id="profile-display-name">Administrator</strong><span>FITAURA admin account</span></div></div>
                    <div class="profile-fields">
                        <label class="profile-field" for="profile-name">Name<input id="profile-name" name="name" type="text" maxlength="255" autocomplete="name" required></label>
                        <label class="profile-field" for="profile-email">Email address<input id="profile-email" name="email" type="email" maxlength="255" autocomplete="email" required></label>
                    </div>
                </section>

                <section class="profile-panel" id="panel-appearance" aria-labelledby="profile-appearance-title" hidden>
                    <span class="eyebrow">Workspace</span><h2 id="profile-appearance-title">Appearance</h2>
                    <p class="profile-settings-section__intro">Choose how the admin workspace looks.</p>
                    <fieldset class="profile-choice-group"><legend>Theme</legend><div class="profile-segmented">
                        <label><input type="radio" name="appearance_theme" value="light"><span>Light</span></label><label><input type="radio" name="appearance_theme" value="dark"><span>Dark</span></label><label><input type="radio" name="appearance_theme" value="system"><span>System</span></label>
                    </div></fieldset>
                </section>

                <section class="profile-panel" id="panel-account" aria-labelledby="profile-account-title" hidden>
                    <span class="eyebrow">Account security</span><h2 id="profile-account-title">Account</h2>
                    <p class="profile-settings-section__intro">Review your administrator account and update its password.</p>
                    <div class="profile-account-meta"><div><span>Admin ID</span><strong id="profile-admin-id">—</strong></div><div><span>Account created</span><strong id="profile-created-at">—</strong></div></div>
                    <div class="profile-settings-divider"></div>
                    <h3 class="profile-password-heading">Change password</h3>
                    <p class="profile-settings-section__intro">Leave the password fields blank to keep your current password.</p>
                    <div class="profile-fields">
                        <label class="profile-field profile-field--wide" for="profile-current-password">Current password<input id="profile-current-password" name="current_password" type="password" autocomplete="current-password"></label>
                        <label class="profile-field" for="profile-password">New password<input id="profile-password" name="password" type="password" minlength="8" autocomplete="new-password"></label>
                        <label class="profile-field" for="profile-password-confirmation">Confirm new password<input id="profile-password-confirmation" name="password_confirmation" type="password" minlength="8" autocomplete="new-password"></label>
                    </div>
                </section>

                <p id="profile-form-message" class="category-form__message profile-form-message" role="alert" hidden></p>
                <div class="profile-form-actions"><button type="submit" class="btn btn--primary" id="profile-submit">Save changes</button><span class="profile-saved" id="profile-saved" role="status" aria-live="polite"></span></div>
            </form>
        </section>
    </div>
</div>
@endsection
@push('styles')<link rel="stylesheet" href="{{ asset('assets/css/admin-profile.css') }}?v={{ filemtime(public_path('assets/css/admin-profile.css')) }}">@endpush
@push('scripts')<script src="{{ asset('assets/js/admin-profile.js') }}?v={{ filemtime(public_path('assets/js/admin-profile.js')) }}" defer></script>@endpush
