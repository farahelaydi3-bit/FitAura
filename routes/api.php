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

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

Route::post('/admin/login', [AdminAuthController::class, 'login']);
Route::get('/admin/me', [AdminAuthController::class, 'me'])->middleware('auth:sanctum');
Route::post('/admin/logout', [AdminAuthController::class, 'logout'])->middleware('auth:sanctum');
Route::get('/admin/dashboard/stats', [AdminDashboardController::class, 'stats'])
    ->middleware('auth:sanctum');

Route::get('/admin/dashboard/map', [AdminDashboardController::class, 'mapData'])
    ->middleware('auth:sanctum');

Route::get('/admin/categories', [AdminCategoryController::class, 'index'])
    ->middleware('auth:sanctum');

Route::post('/admin/categories', [AdminCategoryController::class, 'store'])
    ->middleware('auth:sanctum');

Route::put('/admin/categories/{category}', [AdminCategoryController::class, 'update'])
    ->middleware('auth:sanctum');

Route::delete('/admin/categories/{category}', [AdminCategoryController::class, 'destroy'])
    ->middleware('auth:sanctum');

Route::get('/admin/plans', [AdminPlanController::class, 'index'])
    ->middleware('auth:sanctum');

Route::post('/admin/plans', [AdminPlanController::class, 'store'])
    ->middleware('auth:sanctum');

Route::put('/admin/plans/{plan}', [AdminPlanController::class, 'update'])
    ->middleware('auth:sanctum');

Route::delete('/admin/plans/{plan}', [AdminPlanController::class, 'destroy'])
    ->middleware('auth:sanctum');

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
