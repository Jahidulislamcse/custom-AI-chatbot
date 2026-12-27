<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Models\Lead;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class LeadController extends Controller
{
    public function index(): Response
    {
        $leads = Lead::latest('id')->get();

        return Inertia::render('Leads/LeadManager', [
            'leads' => $leads,
        ]);
    }

    public function updateStatus(Request $request, int $id): RedirectResponse
    {
        $data = $request->validate([
            'status' => ['required', 'in:new,contacted,qualified,closed'],
        ]);

        Lead::findOrFail($id)->update(['status' => $data['status']]);

        return back();
    }

    public function export(): StreamedResponse
    {
        $leads = Lead::latest('id')->get();

        return response()->streamDownload(function () use ($leads) {
            $out = fopen('php://output', 'w');
            fputcsv($out, ['ID', 'Name', 'Phone', 'Email', 'Inquiry', 'Channel', 'Status', 'Created At']);

            foreach ($leads as $lead) {
                fputcsv($out, [
                    $lead->id,
                    $lead->name,
                    $lead->phone,
                    $lead->email,
                    $lead->inquiry,
                    $lead->channel,
                    $lead->status,
                    $lead->created_at?->toDateTimeString(),
                ]);
            }

            fclose($out);
        }, 'leads-' . now()->format('Y-m-d') . '.csv', [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }
}
