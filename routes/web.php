<?php

use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return redirect('/fitaura/index.html');
});

// Blade routes serve the admin interface shell; Sanctum API routes handle authentication and data.
Route::view('/admin/login', 'admin.login')->name('admin.login');
Route::redirect('/admin', '/admin/dashboard');

Route::prefix('admin')->name('admin.')->group(function () {
    Route::view('/dashboard', 'admin.dashboard')->name('dashboard');
    Route::view('/campaigns', 'admin.campaigns')->name('campaigns');
    Route::view('/boards', 'admin.boards')->name('boards');
    Route::view('/merchants', 'admin.merchants')->name('merchants');
    Route::view('/profile', 'admin.profile')->name('profile');
    Route::view('/plans', 'admin.plans')->name('plans');
    Route::view('/categories', 'admin.categories')->name('categories');
});
