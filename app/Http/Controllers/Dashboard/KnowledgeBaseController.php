<?php

namespace App\Http\Controllers\Dashboard;

use App\Contracts\AiProviderInterface;
use App\Contracts\VectorStoreInterface;
use App\Http\Controllers\Controller;
use App\Jobs\IndexKnowledgeSourceJob;
use App\Models\ChannelConnection;
use App\Models\KnowledgeSource;
use App\Models\TenantBrand;
use App\Services\Ai\AiChatService;
use App\Services\Billing\QuotaService;
use App\Services\KnowledgeBase\KnowledgeBaseService;
use App\Services\SettingsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class KnowledgeBaseController extends Controller
{
    public function index(Request $request, QuotaService $quota): Response
    {
        $business = $request->user()->business;
        $sources = KnowledgeSource::with(['brand:id,name'])->withCount('chunks')->latest('id')->get();
        $brands = TenantBrand::orderBy('name')->get(['id', 'name']);
        $connections = ChannelConnection::orderBy('channel')
            ->orderBy('account_name')
            ->get(['id', 'tenant_brand_id', 'channel', 'account_name', 'external_account_id', 'is_active']);

        return Inertia::render('KnowledgeBase/KbManager', [
            'sources' => $sources,
            'brands' => $brands,
            'selectedBrandId' => $request->integer('brand_id') ?: null,
            'connections' => $connections,
            'canAdd' => $quota->canAddKnowledgeSource($business),
        ]);
    }

    public function store(Request $request, QuotaService $quota): RedirectResponse
    {
        $business = $request->user()->business;

        if (! $quota->canAddKnowledgeSource($business)) {
            return back()->withErrors(['quota' => 'Knowledge base source limit reached for your current plan.']);
        }

        $data = $request->validate([
            'type' => ['required', 'in:faq,text,pdf'],
            'title' => ['required', 'string', 'max:200'],
            'content' => ['nullable', 'string', 'max:100000'],
            'question' => ['nullable', 'string', 'max:1000'],
            'answer' => ['nullable', 'string', 'max:10000'],
            'faqs' => ['nullable', 'array'],
            'tenant_brand_id' => ['nullable', 'integer'],
            'target_connection_ids' => ['nullable', 'array'],
            'target_connection_ids.*' => ['integer'],
            'file' => ['nullable', 'file', 'extensions:pdf,doc,docx', 'max:10240'],
        ]);

        $tenantBrandId = null;
        if (! empty($data['tenant_brand_id'])) {
            $tenantBrandId = TenantBrand::where('business_id', $business->id)
                ->where('id', (int) $data['tenant_brand_id'])
                ->value('id');
            $tenantBrandId = $tenantBrandId ? (int) $tenantBrandId : null;
        }

        if (! $tenantBrandId) {
            return back()->withErrors([
                'tenant_brand_id' => 'Please create and select a Business first before training your Knowledge Base.',
            ]);
        }

        $targetIds = null;
        if (! empty($data['target_connection_ids'])) {
            $validIds = ChannelConnection::where('business_id', $business->id)
                ->whereIn('id', array_map('intval', $data['target_connection_ids']))
                ->pluck('id')
                ->map(fn ($id) => (int) $id)
                ->values()
                ->all();
            $targetIds = ! empty($validIds) ? $validIds : null;
        }

        $filePath = null;
        $content = $data['content'] ?? '';

        if ($data['type'] === 'faq') {
            if (! empty($data['faqs'])) {
                $faqData = $request->validate([
                    'faqs' => ['required', 'array', 'min:1'],
                    'faqs.*.question' => ['required', 'string', 'max:1000'],
                    'faqs.*.answer' => ['required', 'string', 'max:10000'],
                ]);
                $content = collect($faqData['faqs'])
                    ->map(fn ($item) => 'Q: ' . trim($item['question']) . "\nA: " . trim($item['answer']))
                    ->implode("\n\n");
            } else {
                $request->validate([
                    'question' => ['required', 'string', 'max:1000'],
                    'answer' => ['required', 'string', 'max:10000'],
                ]);
                $content = "Q: {$data['question']}\nA: {$data['answer']}";
            }
        } elseif ($data['type'] === 'pdf') {
            $request->validate(['file' => ['required', 'file', 'extensions:pdf,doc,docx', 'max:10240']]);
            $ext = strtolower($request->file('file')->getClientOriginalExtension() ?: 'pdf');
            $filePath = $request->file('file')->storeAs("kb/{$business->id}", Str::uuid() . ".{$ext}", 'local');
        } else {
            $request->validate(['content' => ['required', 'string', 'max:100000']]);
        }

        $source = KnowledgeSource::create([
            'business_id' => $business->id,
            'tenant_brand_id' => $tenantBrandId,
            'type' => $data['type'],
            'title' => $data['title'],
            'content' => $content,
            'file_path' => $filePath,
            'target_connection_ids' => $targetIds,
            'status' => 'pending',
        ]);

        IndexKnowledgeSourceJob::dispatch($source->id);

        return back()->with('status', 'Knowledge source added and queued for indexing.');
    }

    public function reindex(int $id): RedirectResponse
    {
        $source = KnowledgeSource::findOrFail($id);
        $source->update(['status' => 'pending', 'error_message' => null]);

        IndexKnowledgeSourceJob::dispatch($source->id);

        return back()->with('status', 'Re-indexing started.');
    }

    public function destroy(Request $request, int $id, VectorStoreInterface $vectorStore): RedirectResponse
    {
        $source = KnowledgeSource::findOrFail($id);
        $vectorStore->deleteBySource($request->user()->business, $source);

        if ($source->file_path && Storage::disk('local')->exists($source->file_path)) {
            Storage::disk('local')->delete($source->file_path);
        }

        $source->delete();

        return back()->with('status', 'Knowledge source removed.');
    }

    public function playground(
        Request $request,
        KnowledgeBaseService $kbService,
        SettingsService $settingsService,
        AiProviderInterface $ai,
        AiChatService $aiChatService,
    ): JsonResponse {
        $data = $request->validate([
            'question' => ['required', 'string', 'max:1000'],
            'channel_connection_id' => ['nullable', 'integer'],
            'tenant_brand_id' => ['nullable', 'integer'],
        ]);

        $business = $request->user()->business;
        $settings = $settingsService->forBusiness($business);
        $channelConnectionId = ! empty($data['channel_connection_id']) ? (int) $data['channel_connection_id'] : null;
        $tenantBrandId = ! empty($data['tenant_brand_id']) ? (int) $data['tenant_brand_id'] : null;
        $chunks = $kbService->retrieveContext($business, $data['question'], 4, $channelConnectionId, $tenantBrandId);

        $contextBlock = collect($chunks)->pluck('chunk_text')->implode("\n---\n");
        $prompt = ($settings->system_prompt ?: "You are a helpful assistant for {$business->name}.")
            . "\n\n" . $aiChatService->languageInstructionFor($data['question'])
            . ($contextBlock !== '' ? "\n\nBusiness Knowledge Base:\n{$contextBlock}" : '');

        $response = $ai->chatWithTools(
            $business,
            $prompt,
            [['role' => 'user', 'content' => $data['question']]],
        );

        return response()->json([
            'reply' => $response->replyText,
            'model' => $response->model,
            'chunks' => $chunks,
        ]);
    }
}
