<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\Billing\QuotaService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Inertia\Inertia;
use Inertia\Response;

class TeamController extends Controller
{
    public function index(Request $request, QuotaService $quota): Response
    {
        $business = $request->user()->business;
        $members = User::where('business_id', $business->id)
            ->where('role', '!=', 'super_admin')
            ->orderBy('role')
            ->orderBy('name')
            ->get(['id', 'name', 'email', 'role', 'created_at']);

        return Inertia::render('Team/TeamManager', [
            'members' => $members,
            'canAddAgent' => $quota->canAddAgent($business),
        ]);
    }

    public function store(Request $request, QuotaService $quota): RedirectResponse
    {
        $business = $request->user()->business;

        if (! $quota->canAddAgent($business)) {
            return back()->withErrors(['quota' => 'Agent limit reached for your current SaaS plan.']);
        }

        $data = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'email' => ['required', 'email', 'unique:users,email'],
            'password' => ['required', 'string', 'min:6'],
            'role' => ['required', 'in:agent,tenant_admin'],
        ]);

        User::create([
            'business_id' => $business->id,
            'name' => $data['name'],
            'email' => $data['email'],
            'password' => Hash::make($data['password']),
            'role' => $data['role'],
        ]);

        return back()->with('status', 'Team member added.');
    }

    public function destroy(Request $request, int $id): RedirectResponse
    {
        $member = User::where('business_id', $request->user()->business_id)
            ->where('role', '!=', 'super_admin')
            ->findOrFail($id);

        if ($member->id === $request->user()->id) {
            return back()->withErrors(['team' => 'You cannot delete your own account here.']);
        }

        $member->delete();

        return back()->with('status', 'Team member removed.');
    }
}
