<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class ImpersonationController extends Controller
{
    public function start(Request $request, int $userId): RedirectResponse
    {
        $actor = $request->user();
        $target = User::findOrFail($userId);

        if ($actor->id === $target->id) {
            return back();
        }

        if ($actor->role === 'super_admin') {
            if ($target->role === 'super_admin') {
                abort(403, 'Cannot impersonate another super admin.');
            }
        } elseif ($actor->role === 'tenant_admin') {
            if ($target->role !== 'agent' || (int) $target->business_id !== (int) $actor->business_id) {
                abort(403, 'Tenant admins can only preview agents in their own workspace.');
            }
        } else {
            abort(403, 'Unauthorized.');
        }

        if (! $request->session()->has('impersonator_id')) {
            $request->session()->put('impersonator_id', $actor->id);
        }

        Auth::login($target);

        return redirect()->route('dashboard');
    }

    public function stop(Request $request): RedirectResponse
    {
        $impersonatorId = $request->session()->pull('impersonator_id');

        if (! $impersonatorId) {
            return redirect()->route('dashboard');
        }

        $original = User::findOrFail($impersonatorId);
        Auth::login($original);

        return $original->role === 'super_admin'
            ? redirect()->route('admin.users.index')
            : redirect()->route('team.index');
    }
}
