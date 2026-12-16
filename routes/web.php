<?php

use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return redirect('/fitaura/index.html');
});

Route::view('/login', 'auth.login')->name('login');
Route::view('/register', 'auth.register')->name('register');

// Blade routes serve user authentication and the admin interface; Sanctum API routes handle account requests.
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
