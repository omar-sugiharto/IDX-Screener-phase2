<?php

use App\Http\Controllers\ScreenerController;
use Illuminate\Support\Facades\Route;

// Public screener pages (no login needed)
Route::get('/', [ScreenerController::class, 'home'])->name('home');
Route::get('/list', [ScreenerController::class, 'list'])->name('screener.list');
Route::get('/method', [ScreenerController::class, 'method'])->name('screener.method');
// The old "What changed" page now lives on the home page; keep old bookmarks working.
Route::permanentRedirect('/changes', '/');
Route::get('/search', [ScreenerController::class, 'search'])->name('screener.search');
Route::get('/stock/{code}', [ScreenerController::class, 'stock'])
    ->where('code', '[A-Za-z0-9]{1,10}')
    ->name('screener.stock');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::inertia('dashboard', 'dashboard')->name('dashboard');
});

require __DIR__.'/settings.php';
