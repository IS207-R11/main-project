<?php

use App\Exceptions\BusinessRuleViolation;
use App\Http\Middleware\CheckOwner;
use App\Http\Middleware\CheckRole;
use App\Http\Middleware\JwtAuth;
use App\Http\Middleware\OptionalJwtAuth;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->trustProxies(at: '*');
        $middleware->alias([
            'jwt.auth' => JwtAuth::class,
            'jwt.optional' => OptionalJwtAuth::class,
            'role' => CheckRole::class,
            'owner' => CheckOwner::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $isApi = fn (Request $request): bool => $request->is('api/*') || $request->expectsJson();

        $exceptions->shouldRenderJsonWhen($isApi);

        $exceptions->render(function (BusinessRuleViolation $e, Request $request) use ($isApi) {
            if ($isApi($request)) {
                return response()->json(['status' => 'error', 'message' => $e->getMessage()], $e->status);
            }
        });

        $exceptions->render(function (NotFoundHttpException $e, Request $request) use ($isApi) {
            if ($isApi($request)) {
                $message = $e->getPrevious() instanceof ModelNotFoundException
                    ? 'Không tìm thấy dữ liệu yêu cầu.'
                    : 'Không tìm thấy đường dẫn yêu cầu.';

                return response()->json(['status' => 'error', 'message' => $message], 404);
            }
        });

        $exceptions->render(function (AccessDeniedHttpException $e, Request $request) use ($isApi) {
            if ($isApi($request) && $e->getPrevious() instanceof AuthorizationException) {
                return response()->json(['status' => 'error', 'message' => 'Bạn không có quyền thực hiện thao tác này.'], 403);
            }
        });

        // Không bao giờ trả chi tiết lỗi nội bộ (SQL, stack trace) cho client khi APP_DEBUG=false.
        $exceptions->render(function (Throwable $e, Request $request) use ($isApi) {
            if ($isApi($request) && ! $e instanceof HttpExceptionInterface && ! config('app.debug')
                && ! $e instanceof ValidationException
                && ! $e instanceof AuthenticationException
                && ! $e instanceof HttpResponseException) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Đã có lỗi xảy ra phía máy chủ. Vui lòng thử lại sau.',
                ], 500);
            }
        });
    })->create();
