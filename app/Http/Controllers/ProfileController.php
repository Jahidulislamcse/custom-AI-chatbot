<?php

namespace App\Http\Controllers;

use App\Http\Requests\ProfileUpdateRequest;
use App\Services\SettingsService;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Redirect;
use Inertia\Inertia;
use Inertia\Response;

class ProfileController extends Controller
{
    /**
     * Display the user's profile form.
     */
    public function edit(Request $request, SettingsService $settingsService): Response
    {
        $user = $request->user();
        $business = $user->business;
        $businessProfile = null;

        if ($business) {
            $settings = $settingsService->forBusiness($business);
            $sub = $business->activeSubscription()->with('plan')->first();
            $businessProfile = [
                'id' => $business->id,
                'name' => $business->name,
                'slug' => $business->slug,
                'widget_title' => $settings->widget_title ?? $business->name,
                'widget_color' => $settings->widget_color ?? '#0ea5e9',
                'bot_avatar_path' => $settings->bot_avatar_path ?? '',
                'plan_name' => $sub?->plan?->name ?? 'Starter',
                'ends_at' => $sub?->ends_at?->format('M d, Y'),
            ];
        }

        return Inertia::render('Profile/Edit', [
            'mustVerifyEmail' => $user instanceof MustVerifyEmail,
            'status' => session('status'),
            'businessProfile' => $businessProfile,
        ]);
    }

    public function updateBusiness(Request $request, SettingsService $settingsService): RedirectResponse
    {
        $user = $request->user();
        if (! $user->business || ! in_array($user->role, ['tenant_admin', 'super_admin'], true)) {
            abort(403, 'Unauthorized.');
        }

        $data = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'widget_title' => ['nullable', 'string', 'max:100'],
            'widget_color' => ['nullable', 'string', 'max:20'],
            'bot_avatar_file' => ['nullable', 'image', 'max:5120'],
        ]);

        $business = $user->business;
        $business->update(['name' => $data['name']]);

        $settings = $settingsService->forBusiness($business);
        $settingsPayload = array_filter([
            'widget_title' => $data['widget_title'] ?? null,
            'widget_color' => $data['widget_color'] ?? null,
        ], fn ($v) => $v !== null);

        if ($request->hasFile('bot_avatar_file')) {
            $settingsPayload['bot_avatar_path'] = '/storage/' . $request->file('bot_avatar_file')->store('avatars', 'public');
        }

        if (! empty($settingsPayload)) {
            $settings->update($settingsPayload);
        }

        return Redirect::route('profile.edit')->with('status', 'Business profile updated.');
    }

    /**
     * Update the user's profile information.
     */
    public function update(ProfileUpdateRequest $request): RedirectResponse
    {
        $request->user()->fill($request->validated());

        if ($request->hasFile('avatar_file')) {
            $request->validate(['avatar_file' => ['image', 'max:2048']]);
            $request->user()->avatar_path = '/storage/' . $request->file('avatar_file')->store('avatars', 'public');
        } elseif ($request->filled('avatar_url')) {
            $request->validate(['avatar_url' => ['string', 'max:500']]);
            $request->user()->avatar_path = $request->input('avatar_url');
        }

        if ($request->user()->isDirty('email')) {
            $request->user()->email_verified_at = null;
        }

        $request->user()->save();

        return Redirect::route('profile.edit');
    }

    /**
     * Delete the user's account.
     */
    public function destroy(Request $request): RedirectResponse
    {
        $request->validate([
            'password' => ['required', 'current_password'],
        ]);

        $user = $request->user();

        Auth::logout();

        $user->delete();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return Redirect::to('/');
    }
}
