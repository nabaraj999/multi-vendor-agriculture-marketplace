<?php

use App\Http\Controllers\AdminController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\CatalogController;
use App\Http\Controllers\FarmerController;
use App\Http\Controllers\ProductController;
use App\Http\Middleware\RejectSuspended;
use Illuminate\Support\Facades\Route;

// JSON API. It lives here so it shares the session and CSRF protection with the React app.
Route::prefix('api')->group(function () {
    Route::get('me', [AuthController::class, 'me']);
    Route::get('categories', [CatalogController::class, 'categories']);
    Route::get('cooperatives', [CatalogController::class, 'cooperatives']);
    Route::get('products', [CatalogController::class, 'products']);

    Route::middleware('throttle:10,1')->group(function () {
        Route::post('register', [AuthController::class, 'register']);
        Route::post('login', [AuthController::class, 'login']);
    });

    Route::middleware(['auth', RejectSuspended::class])->group(function () {
        Route::post('logout', [AuthController::class, 'logout']);

        Route::middleware('role:farmer,cooperative')->group(function () {
            Route::apiResource('my-products', ProductController::class)
                ->except('show')
                ->parameters(['my-products' => 'product']);
        });

        Route::middleware('role:cooperative')->group(function () {
            Route::get('farmers', [FarmerController::class, 'index']);
            Route::post('farmers', [FarmerController::class, 'store']);
            Route::post('farmers/{farmer}/verify', [FarmerController::class, 'verify']);
        });

        Route::middleware('role:admin')->prefix('admin')->group(function () {
            Route::get('cooperatives', [AdminController::class, 'cooperatives']);
            Route::post('cooperatives/{cooperative}/approve', [AdminController::class, 'approve']);
            Route::get('users', [AdminController::class, 'users']);
            Route::get('stats', [AdminController::class, 'stats']);
            Route::post('users/{user}/suspend', [AdminController::class, 'suspend']);
            Route::post('categories', [AdminController::class, 'storeCategory']);
            Route::put('categories/{category}', [AdminController::class, 'updateCategory']);
            Route::delete('categories/{category}', [AdminController::class, 'destroyCategory']);
            Route::get('products', [AdminController::class, 'products']);
            Route::post('products/{product}/block', [AdminController::class, 'block']);
        });
    });

    Route::any('{any}', fn () => abort(404))->where('any', '.*');
});

// Every other URL is handled by React Router.
Route::view('/{any?}', 'app')->where('any', '.*');
