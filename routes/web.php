<?php

use App\Http\Controllers\Admin\SuperAdminController;
use App\Http\Controllers\Auth\ImpersonationController;
use App\Http\Controllers\Dashboard\AnalyticsController;
use App\Http\Controllers\Dashboard\ChannelController;
use App\Http\Controllers\Dashboard\InboxController;
use App\Http\Controllers\Dashboard\KnowledgeBaseController;
use App\Http\Controllers\Dashboard\LeadController;
use App\Http\Controllers\Dashboard\MetaOAuthController;
use App\Http\Controllers\Dashboard\NotificationController;
use App\Http\Controllers\Dashboard\TeamController;
use App\Http\Controllers\Dashboard\TenantBrandController;
use App\Http\Controllers\Dashboard\WorkspacePageController;
use App\Http\Controllers\ProfileController;
use App\Models\Business;
use App\Models\Plan;
use App\Models\PlatformSetting;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    $ps = PlatformSetting::first();

    return Inertia::render('Welcome', [
        'plans' => Plan::where('is_active', true)->orderBy('price_bdt')->get(),
        'sliders' => collect($ps?->sliders_json ?? [])->where('is_active', true)->values()->all(),
        'demoWidgetKey' => Business::where('is_active', true)->orderBy('id')->value('widget_key'),
    ]);
})->name('home');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::post('/profile/business', [ProfileController::class, 'updateBusiness'])->name('profile.business');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');

    // Notifications (Top Header Bar)
    Route::post('/notifications/{id}/read', [NotificationController::class, 'markRead'])->name('notifications.read');
    Route::post('/notifications/read-all', [NotificationController::class, 'markAllRead'])->name('notifications.readAll');

    // Role Impersonation (Super Admin -> Tenant/Agent, Tenant Admin -> Own Agent)
    Route::post('/impersonate/stop', [ImpersonationController::class, 'stop'])->name('impersonate.stop');
    Route::post('/impersonate/{userId}', [ImpersonationController::class, 'start'])
        ->middleware('role:super_admin,tenant_admin')
        ->name('impersonate.start');

    // Dashboard Overview
    Route::get('/dashboard', [WorkspacePageController::class, 'overview'])->name('dashboard');

    // Tenant Workspace Routes (all roles inside a business)
    Route::middleware('tenant')->group(function () {
        Route::get('/inbox', [InboxController::class, 'index'])->name('inbox.index');
        Route::post('/inbox/canned-replies', [InboxController::class, 'updateCannedReplies'])->name('inbox.canned-replies');
        Route::post('/inbox/{id}/reply', [InboxController::class, 'reply'])->name('inbox.reply');
        Route::post('/inbox/{id}/handover', [InboxController::class, 'handover'])->name('inbox.handover');

        Route::get('/leads', [LeadController::class, 'index'])->name('leads.index');
        Route::post('/leads/{id}/status', [LeadController::class, 'updateStatus'])->name('leads.status');
        Route::get('/leads/export', [LeadController::class, 'export'])->name('leads.export');

        Route::get('/knowledge-base', [KnowledgeBaseController::class, 'index'])->name('kb.index');
        Route::post('/knowledge-base', [KnowledgeBaseController::class, 'store'])->name('kb.store');
        Route::post('/knowledge-base/{id}/reindex', [KnowledgeBaseController::class, 'reindex'])->name('kb.reindex');
        Route::delete('/knowledge-base/{id}', [KnowledgeBaseController::class, 'destroy'])->name('kb.destroy');
        Route::post('/knowledge-base/playground', [KnowledgeBaseController::class, 'playground'])->name('kb.playground');
        Route::get('/channels', [ChannelController::class, 'index'])->name('channels.index');
        Route::post('/channels', [ChannelController::class, 'store'])->name('channels.store');
        Route::put('/channels/{id}', [ChannelController::class, 'update'])->name('channels.update');
        Route::post('/channels/{id}/toggle', [ChannelController::class, 'toggle'])->name('channels.toggle');
        Route::delete('/channels/{id}', [ChannelController::class, 'destroy'])->name('channels.destroy');
        Route::get('/channels/meta/redirect', [MetaOAuthController::class, 'redirect'])->name('channels.meta.redirect');
        Route::get('/channels/meta/callback', [MetaOAuthController::class, 'callback'])->name('channels.meta.callback');
        Route::get('/analytics', [AnalyticsController::class, 'index'])->name('analytics.index');

        // Tenant Admin & Super Admin only
        Route::middleware('role:tenant_admin,super_admin')->group(function () {
            Route::get('/businesses', [TenantBrandController::class, 'index'])->name('businesses.index');
            Route::post('/businesses', [TenantBrandController::class, 'store'])->name('businesses.store');
            Route::put('/businesses/{id}', [TenantBrandController::class, 'update'])->name('businesses.update');
            Route::delete('/businesses/{id}', [TenantBrandController::class, 'destroy'])->name('businesses.destroy');
            Route::get('/team', [TeamController::class, 'index'])->name('team.index');
            Route::post('/team', [TeamController::class, 'store'])->name('team.store');
            Route::delete('/team/{id}', [TeamController::class, 'destroy'])->name('team.destroy');
            Route::get('/settings', [WorkspacePageController::class, 'settings'])->name('settings.index');
            Route::post('/settings', [WorkspacePageController::class, 'updateSettings'])->name('settings.update');
            Route::get('/billing', [WorkspacePageController::class, 'billing'])->name('billing.index');
        });
    });

    // Super Admin SaaS Routes
    Route::middleware('role:super_admin')->prefix('admin')->name('admin.')->group(function () {
        Route::get('/tenants', [SuperAdminController::class, 'tenants'])->name('tenants.index');
        Route::post('/tenants', [SuperAdminController::class, 'storeTenant'])->name('tenants.store');
        Route::put('/tenants/{id}', [SuperAdminController::class, 'updateTenant'])->name('tenants.update');
        Route::post('/tenants/{id}/toggle', [SuperAdminController::class, 'toggleTenant'])->name('tenants.toggle');
        Route::post('/tenants/{id}/plan', [SuperAdminController::class, 'updateTenantPlan'])->name('tenants.plan');
        Route::post('/tenants/{id}/enter', [SuperAdminController::class, 'enterWorkspace'])->name('tenants.enter');
        Route::post('/tenants/exit', [SuperAdminController::class, 'exitWorkspace'])->name('tenants.exit');
        Route::delete('/tenants/{id}', [SuperAdminController::class, 'destroyTenant'])->name('tenants.destroy');

        Route::get('/plans', [SuperAdminController::class, 'plans'])->name('plans.index');
        Route::post('/plans', [SuperAdminController::class, 'storePlan'])->name('plans.store');
        Route::put('/plans/{id}', [SuperAdminController::class, 'updatePlan'])->name('plans.update');
        Route::delete('/plans/{id}', [SuperAdminController::class, 'destroyPlan'])->name('plans.destroy');

        Route::get('/analytics', [SuperAdminController::class, 'analytics'])->name('analytics.index');
        Route::get('/analytics/export', [SuperAdminController::class, 'exportAnalytics'])->name('analytics.export');

        Route::get('/users', [SuperAdminController::class, 'users'])->name('users.index');
        Route::post('/users', [SuperAdminController::class, 'storeUser'])->name('users.store');
        Route::put('/users/{id}', [SuperAdminController::class, 'updateUser'])->name('users.update');
        Route::post('/users/{id}/toggle', [SuperAdminController::class, 'toggleUser'])->name('users.toggle');
        Route::delete('/users/{id}', [SuperAdminController::class, 'destroyUser'])->name('users.destroy');

        Route::get('/system', [SuperAdminController::class, 'systemHealth'])->name('system.index');
        Route::post('/system/retry', [SuperAdminController::class, 'retryFailedJobs'])->name('system.retry');
        Route::post('/system/flush', [SuperAdminController::class, 'flushFailedJobs'])->name('system.flush');

        Route::get('/settings', [SuperAdminController::class, 'settings'])->name('settings.index');
        Route::post('/settings', [SuperAdminController::class, 'updateSettings'])->name('settings.update');
        Route::post('/settings/test-ai', [SuperAdminController::class, 'testAiKey'])->name('settings.test-ai');
        Route::post('/settings/clear-cache', [SuperAdminController::class, 'clearCache'])->name('settings.clear-cache');
        Route::post('/broadcast', [SuperAdminController::class, 'broadcastNotification'])->name('broadcast');
    });
});

require __DIR__.'/auth.php';
