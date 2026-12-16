<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CampaignController;
use App\Http\Controllers\Api\CampaignUpdateController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\DonationController;
use App\Http\Controllers\Api\ReportController;
use Illuminate\Support\Facades\Route;

Route::get('/health', fn () => response()->json(['status' => 'ok']));

Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:5,1');

Route::get('/categories', [CategoryController::class, 'index']);
Route::get('/campaigns', [CampaignController::class, 'index']);
Route::get('/campaigns/{campaign}', [CampaignController::class, 'show'])->whereNumber('campaign');
Route::get('/campaigns/{campaign}/donors', [CampaignController::class, 'donors'])->whereNumber('campaign');

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);

    Route::get('/donations', [DonationController::class, 'index']);
    Route::get('/donations/{donation}', [DonationController::class, 'show'])->whereNumber('donation');

    Route::middleware('role:donatur')->group(function () {
        Route::post('/donations', [DonationController::class, 'store']);
        Route::post('/donations/{donation}/pay', [DonationController::class, 'pay'])->whereNumber('donation');
        Route::delete('/donations/{donation}', [DonationController::class, 'destroy'])->whereNumber('donation');
    });

    Route::middleware('role:pengelola')->group(function () {
        Route::post('/categories', [CategoryController::class, 'store']);
        Route::put('/categories/{category}', [CategoryController::class, 'update']);
        Route::delete('/categories/{category}', [CategoryController::class, 'destroy']);

        Route::get('/my-campaigns', [CampaignController::class, 'mine']);
        Route::post('/campaigns', [CampaignController::class, 'store']);
        Route::put('/campaigns/{campaign}', [CampaignController::class, 'update']);
        Route::delete('/campaigns/{campaign}', [CampaignController::class, 'destroy']);
        Route::post('/campaigns/{campaign}/image', [CampaignController::class, 'uploadImage']);
        Route::post('/campaigns/{campaign}/activate', [CampaignController::class, 'activate']);
        Route::post('/campaigns/{campaign}/close', [CampaignController::class, 'close']);

        Route::post('/campaigns/{campaign}/updates', [CampaignUpdateController::class, 'store']);
        Route::put('/campaign-updates/{campaignUpdate}', [CampaignUpdateController::class, 'update']);
        Route::delete('/campaign-updates/{campaignUpdate}', [CampaignUpdateController::class, 'destroy']);

        Route::get('/reports/donations', [ReportController::class, 'donations']);
        Route::get('/reports/donations/export', [ReportController::class, 'export']);
    });
});