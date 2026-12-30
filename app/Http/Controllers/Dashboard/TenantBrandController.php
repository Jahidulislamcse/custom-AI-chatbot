<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Models\ChannelConnection;
use App\Models\TenantBrand;
use App\Services\Billing\QuotaService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class TenantBrandController extends Controller
{
    public function index(Request $request, QuotaService $quota): Response
    {
        $business = $request->user()->business;

        $brands = TenantBrand::with(['channels:id,tenant_brand_id,channel,account_name,external_account_id,is_active'])
            ->withCount('knowledgeSources')
            ->orderBy('name')
            ->get();

        $channels = ChannelConnection::orderBy('channel')
            ->orderBy('account_name')
            ->get(['id', 'tenant_brand_id', 'channel', 'account_name', 'external_account_id', 'is_active']);

        return Inertia::render('Businesses/BrandManager', [
            'brands' => $brands,
            'channels' => $channels,
            'maxBusinesses' => $quota->maxBusinesses($business),
            'canAddBusiness' => $quota->canAddBusiness($business),
        ]);
    }

    public function store(Request $request, QuotaService $quota): RedirectResponse
    {
        $business = $request->user()->business;

        if (! $quota->canAddBusiness($business)) {
            return back()->withErrors([
                'quota' => "Business limit ({$quota->maxBusinesses($business)}) reached for your current SaaS plan. Upgrade to add more.",
            ]);
        }

        $data = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'description' => ['nullable', 'string', 'max:500'],
            'channel_ids' => ['nullable', 'array'],
            'channel_ids.*' => ['integer'],
        ]);

        $brand = TenantBrand::create([
            'business_id' => $business->id,
            'name' => $data['name'],
            'description' => $data['description'] ?? null,
            'is_active' => true,
        ]);

        if (! empty($data['channel_ids'])) {
            ChannelConnection::where('business_id', $business->id)
                ->whereIn('id', array_map('intval', $data['channel_ids']))
                ->update(['tenant_brand_id' => $brand->id]);
        }

        return back()->with('status', "Business '{$brand->name}' created.");
    }

    public function update(Request $request, int $id): RedirectResponse
    {
        $business = $request->user()->business;
        $brand = TenantBrand::findOrFail($id);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'description' => ['nullable', 'string', 'max:500'],
            'is_active' => ['boolean'],
            'channel_ids' => ['nullable', 'array'],
            'channel_ids.*' => ['integer'],
        ]);

        $brand->update([
            'name' => $data['name'],
            'description' => $data['description'] ?? null,
            'is_active' => $data['is_active'] ?? $brand->is_active,
        ]);

        if (array_key_exists('channel_ids', $data)) {
            ChannelConnection::where('business_id', $business->id)
                ->where('tenant_brand_id', $brand->id)
                ->update(['tenant_brand_id' => null]);

            if (! empty($data['channel_ids'])) {
                ChannelConnection::where('business_id', $business->id)
                    ->whereIn('id', array_map('intval', $data['channel_ids']))
                    ->update(['tenant_brand_id' => $brand->id]);
            }
        }

        return back()->with('status', "Business '{$brand->name}' updated.");
    }

    public function destroy(int $id): RedirectResponse
    {
        $brand = TenantBrand::findOrFail($id);
        $brand->delete();

        return back()->with('status', 'Business deleted.');
    }
}
