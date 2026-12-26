<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AdminAuthController;
use App\Http\Controllers\Api\AdminDashboardController;
use App\Http\Controllers\Api\AdminCategoryController;
use App\Http\Controllers\Api\AdminPlanController;
use App\Http\Controllers\Api\AdminAdCampaignController;
use App\Http\Controllers\Api\AdminPublicBoardController;
use App\Http\Controllers\Api\AdminMerchantController;
use App\Http\Controllers\Api\AdminProfileController;
use App\Http\Controllers\Api\UserAuthController;
use App\Http\Controllers\Api\UserProfileController;
use App\Http\Controllers\Api\WeatherController;
use App\Http\Controllers\Api\ClothingItemController;
use App\Http\Controllers\Api\StylistController;

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

Route::prefix('auth')->middleware('throttle:10,1')->group(function () {
    Route::post('/register', [UserAuthController::class, 'register']);
    Route::post('/login', [UserAuthController::class, 'login']);
});

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/auth/me', [UserAuthController::class, 'me']);
    Route::put('/auth/onboarding', [UserAuthController::class, 'saveOnboarding']);
    Route::post('/auth/logout', [UserAuthController::class, 'logout']);
    Route::get('/user/profile', [UserProfileController::class, 'show']);
    Route::get('/user/clothing-items', [ClothingItemController::class, 'index']);
    Route::post('/user/clothing-items/prepare', [ClothingItemController::class, 'prepare'])->middleware('throttle:5,1');
    Route::post('/user/clothing-items', [ClothingItemController::class, 'store']);
    Route::get('/user/clothing-items/{clothingItem}', [ClothingItemController::class, 'show']);
    Route::put('/user/clothing-items/{clothingItem}', [ClothingItemController::class, 'update']);
    Route::put('/user/clothing-items/{clothingItem}/favorite', [ClothingItemController::class, 'favorite']);
    Route::post('/user/clothing-items/{clothingItem}/worn', [ClothingItemController::class, 'worn']);
    Route::delete('/user/clothing-items/{clothingItem}', [ClothingItemController::class, 'destroy']);
    Route::get('/user/stylist/conversations', [StylistController::class, 'conversations']);
    Route::get('/user/stylist/conversations/{conversation}', [StylistController::class, 'show']);
    Route::post('/user/stylist/messages', [StylistController::class, 'send'])->middleware('throttle:10,1');
    Route::post('/user/stylist/messages/{message}/feedback', [StylistController::class, 'feedback']);
    Route::put('/user/profile', [UserProfileController::class, 'update']);
    Route::post('/user/profile/photo', [UserProfileController::class, 'uploadAvatar']);
    Route::put('/user/preferences', [UserProfileController::class, 'updatePreferences']);
    Route::put('/user/location', [UserProfileController::class, 'updateLocation']);
    Route::put('/user/appearance', [UserProfileController::class, 'updateAppearance']);
    Route::put('/user/notifications', [UserProfileController::class, 'updateNotifications']);
    Route::get('/user/export', [UserProfileController::class, 'export']);
    Route::delete('/user/account', [UserProfileController::class, 'destroy']);
    Route::get('/weather/locations', [WeatherController::class, 'locations'])->middleware('throttle:30,1');
    Route::get('/weather/forecast', [WeatherController::class, 'forecast'])->middleware('throttle:60,1');
});

Route::post('/admin/login', [AdminAuthController::class, 'login']);
Route::get('/admin/me', [AdminAuthController::class, 'me'])->middleware('auth:sanctum');
Route::post('/admin/logout', [AdminAuthController::class, 'logout'])->middleware('auth:sanctum');
Route::get('/admin/dashboard/stats', [AdminDashboardController::class, 'stats'])->middleware('auth:sanctum');
Route::get('/admin/dashboard/map', [AdminDashboardController::class, 'mapData'])->middleware('auth:sanctum');
Route::get('/admin/categories', [AdminCategoryController::class, 'index'])->middleware('auth:sanctum');
Route::post('/admin/categories', [AdminCategoryController::class, 'store'])->middleware('auth:sanctum');
Route::put('/admin/categories/{category}', [AdminCategoryController::class, 'update'])->middleware('auth:sanctum');
Route::delete('/admin/categories/{category}', [AdminCategoryController::class, 'destroy'])->middleware('auth:sanctum');
Route::get('/admin/plans', [AdminPlanController::class, 'index'])->middleware('auth:sanctum');
Route::post('/admin/plans', [AdminPlanController::class, 'store'])->middleware('auth:sanctum');
Route::put('/admin/plans/{plan}', [AdminPlanController::class, 'update'])->middleware('auth:sanctum');
Route::delete('/admin/plans/{plan}', [AdminPlanController::class, 'destroy'])->middleware('auth:sanctum');
Route::get('/admin/campaigns', [AdminAdCampaignController::class, 'index'])->middleware('auth:sanctum');
Route::post('/admin/campaigns', [AdminAdCampaignController::class, 'store'])->middleware('auth:sanctum');
Route::put('/admin/campaigns/{campaign}', [AdminAdCampaignController::class, 'update'])->middleware('auth:sanctum');
Route::delete('/admin/campaigns/{campaign}', [AdminAdCampaignController::class, 'destroy'])->middleware('auth:sanctum');
Route::get('/admin/public-boards', [AdminPublicBoardController::class, 'index'])->middleware('auth:sanctum');
Route::post('/admin/public-boards', [AdminPublicBoardController::class, 'store'])->middleware('auth:sanctum');
Route::put('/admin/public-boards/{board}', [AdminPublicBoardController::class, 'update'])->middleware('auth:sanctum');
Route::delete('/admin/public-boards/{board}', [AdminPublicBoardController::class, 'destroy'])->middleware('auth:sanctum');
Route::get('/admin/merchants', [AdminMerchantController::class, 'index'])->middleware('auth:sanctum');
Route::post('/admin/merchants', [AdminMerchantController::class, 'store'])->middleware('auth:sanctum');
Route::put('/admin/merchants/{merchant}', [AdminMerchantController::class, 'update'])->middleware('auth:sanctum');
Route::delete('/admin/merchants/{merchant}', [AdminMerchantController::class, 'destroy'])->middleware('auth:sanctum');
Route::get('/admin/profile', [AdminProfileController::class, 'show'])->middleware('auth:sanctum');
Route::put('/admin/profile', [AdminProfileController::class, 'update'])->middleware('auth:sanctum');
