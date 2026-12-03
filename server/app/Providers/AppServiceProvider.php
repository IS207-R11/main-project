<?php

namespace App\Providers;

use App\Models\SystemDish;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        if (config('app.env') === 'production') {
            URL::forceScheme('https');
        }

        // `{dish}` nhận cả slug (trang chi tiết) lẫn id (trang quản trị).
        Route::bind('dish', function (string $value): SystemDish {
            return SystemDish::query()
                ->where('slug', $value)
                ->when(ctype_digit($value), fn ($query) => $query->orWhere('id', (int) $value))
                ->firstOrFail();
        });
    }
}
