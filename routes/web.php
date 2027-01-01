<?php

use App\Http\Controllers\AdminController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\CatalogController;
use App\Http\Controllers\FarmerController;
use App\Http\Controllers\OrderController;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\StaffController;
use App\Http\Controllers\VacancyController;
use App\Http\Middleware\RejectSuspended;
use Illuminate\Support\Facades\Route;

// JSON API. It lives here so it shares the session and CSRF protection with the React app.
Route::prefix('api')->group(function () {
    Route::get('me', [AuthController::class, 'me']);
    Route::get('categories', [CatalogController::class, 'categories']);
    Route::get('vacancies', [VacancyController::class, 'index']);
    Route::get('cooperatives', [CatalogController::class, 'cooperatives']);
    Route::get('cooperatives/{id}', [CatalogController::class, 'cooperative'])->whereNumber('id');
    Route::get('products', [CatalogController::class, 'products']);
    Route::get('products/{id}', [CatalogController::class, 'product'])->whereNumber('id');

    Route::middleware('throttle:10,1')->group(function () {
        Route::post('register', [AuthController::class, 'register']);
        Route::post('login', [AuthController::class, 'login']);
    });

    Route::middleware(['auth', RejectSuspended::class])->group(function () {
        Route::post('logout', [AuthController::class, 'logout']);
        Route::put('profile', [ProfileController::class, 'update']);

        Route::post('orders', [OrderController::class, 'store'])->middleware('role:buyer');
        Route::middleware('role:buyer,cooperative')->group(function () {
            Route::get('orders', [OrderController::class, 'index']);
            Route::post('orders/{order}/status', [OrderController::class, 'status']);
        });

        Route::middleware('role:farmer,cooperative')->group(function () {
            Route::apiResource('my-products', ProductController::class)
                ->except('show')
                ->parameters(['my-products' => 'product']);
        });

        Route::middleware('role:cooperative,admin')->group(function () {
            Route::get('staff', [StaffController::class, 'index']);
            Route::post('staff', [StaffController::class, 'store']);
            Route::put('staff/{id}', [StaffController::class, 'update'])->whereNumber('id');
            Route::delete('staff/{id}', [StaffController::class, 'destroy'])->whereNumber('id');
            Route::get('my-vacancies', [VacancyController::class, 'mine']);
            Route::post('my-vacancies', [VacancyController::class, 'store']);
            Route::put('my-vacancies/{vacancy}', [VacancyController::class, 'update']);
            Route::delete('my-vacancies/{vacancy}', [VacancyController::class, 'destroy']);
        });

        Route::middleware('role:cooperative')->group(function () {
            Route::get('farmers', [FarmerController::class, 'index']);
            Route::post('farmers', [FarmerController::class, 'store']);
            Route::post('farmers/{farmer}/verify', [FarmerController::class, 'verify']);
        });

        Route::middleware('role:admin')->prefix('admin')->group(function () {
            Route::get('cooperatives', [AdminController::class, 'cooperatives']);
            Route::post('cooperatives/{cooperative}/approve', [AdminController::class, 'approve']);
            Route::get('documents/{document}', [AdminController::class, 'document']);
            Route::post('cooperatives/{cooperative}/reject', [AdminController::class, 'reject']);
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
