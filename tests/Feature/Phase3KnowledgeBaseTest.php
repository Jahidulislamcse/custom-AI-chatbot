<?php

namespace Tests\Feature;

use App\Models\Business;
use App\Models\KnowledgeChunk;
use App\Models\KnowledgeSource;
use App\Models\Plan;
use App\Models\Subscription;
use App\Models\User;
use App\Services\KnowledgeBase\KnowledgeBaseService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class Phase3KnowledgeBaseTest extends TestCase
{
    use RefreshDatabase;

    private function createTenantUser(int $maxKb = 10): array
    {
        $plan = Plan::create([
            'name' => 'Test Plan',
            'slug' => 'test-' . uniqid(),
            'price_bdt' => 1000,
            'monthly_message_limit' => 1000,
            'max_kb_sources' => $maxKb,
            'max_agents' => 2,
        ]);

        $business = Business::create(['name' => 'KB Biz ' . uniqid()]);
        Subscription::create(['business_id' => $business->id, 'plan_id' => $plan->id, 'status' => 'active']);
        $user = User::factory()->create(['business_id' => $business->id, 'role' => 'tenant_admin']);

        return [$business, $user];
    }

    public function test_faq_upload_indexes_chunks_and_enforces_quota(): void
    {
        [$business, $user] = $this->createTenantUser(maxKb: 1);

        $this->actingAs($user)->post('/knowledge-base', [
            'type' => 'faq',
            'title' => 'Delivery Policy',
            'question' => 'How much is Dhaka delivery?',
            'answer' => 'Inside Dhaka delivery is 60 BDT.',
        ])->assertRedirect();

        $source = KnowledgeSource::withoutGlobalScope('business')->where('business_id', $business->id)->first();
        $this->assertNotNull($source);
        $this->assertSame('indexed', $source->status);
        $this->assertGreaterThanOrEqual(1, KnowledgeChunk::withoutGlobalScope('business')->where('knowledge_source_id', $source->id)->count());

        // Second source should be blocked by max_kb_sources = 1
        $this->actingAs($user)->post('/knowledge-base', [
            'type' => 'text',
            'title' => 'Extra Doc',
            'content' => 'Should fail quota.',
        ])->assertSessionHasErrors('quota');
    }

    public function test_vector_search_isolates_by_business_id_and_playground_works(): void
    {
        [$bizA, $userA] = $this->createTenantUser();
        [$bizB, $userB] = $this->createTenantUser();

        $this->actingAs($userA)->post('/knowledge-base', [
            'type' => 'faq',
            'title' => 'Pricing A',
            'question' => 'What is the price of Alpha?',
            'answer' => 'Alpha costs 5000 BDT.',
        ])->assertRedirect();

        $this->actingAs($userB)->post('/knowledge-base', [
            'type' => 'faq',
            'title' => 'Pricing B',
            'question' => 'What is the price of Beta?',
            'answer' => 'Beta costs 9000 BDT.',
        ])->assertRedirect();

        $kb = app(KnowledgeBaseService::class);
        $resultsA = $kb->retrieveContext($bizA, 'Alpha price');

        $this->assertNotEmpty($resultsA);
        $this->assertStringContainsString('Alpha', $resultsA[0]['chunk_text']);
        foreach ($resultsA as $r) {
            $this->assertStringNotContainsString('Beta', $r['chunk_text']);
        }

        // Playground endpoint
        Http::fake();
        $this->actingAs($userA)->postJson('/knowledge-base/playground', [
            'question' => 'What is the price of Alpha?',
        ])->assertOk()->assertJsonStructure(['reply', 'model', 'chunks']);

        // Delete source removes chunks
        $sourceA = KnowledgeSource::withoutGlobalScope('business')->where('business_id', $bizA->id)->first();
        $this->actingAs($userA)->delete("/knowledge-base/{$sourceA->id}")->assertRedirect();
        $this->assertSame(0, KnowledgeChunk::withoutGlobalScope('business')->where('knowledge_source_id', $sourceA->id)->count());
    }

    public function test_multiple_faqs_and_docx_upload_extract_and_index(): void
    {
        [$biz, $user] = $this->createTenantUser();

        $this->actingAs($user)->post('/knowledge-base', [
            'type' => 'faq',
            'title' => 'Multi Banglish FAQs',
            'faqs' => [
                ['question' => 'Delivery charge koto?', 'answer' => 'ঢাকায় ৬০ টাকা।'],
                ['question' => 'Office kothay?', 'answer' => 'বনানী, ঢাকা।'],
            ],
        ])->assertRedirect();

        $this->assertDatabaseHas('knowledge_sources', [
            'business_id' => $biz->id,
            'title' => 'Multi Banglish FAQs',
            'status' => 'indexed',
        ]);

        // Create a real minimal .docx ZIP in memory
        $tmpDocx = tempnam(sys_get_temp_dir(), 'kb_test_') . '.docx';
        $zip = new \ZipArchive();
        $zip->open($tmpDocx, \ZipArchive::CREATE | \ZipArchive::OVERWRITE);
        $zip->addFromString('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/></Types>');
        $zip->addFromString('word/document.xml', '<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Hello from DOCX knowledge base!</w:t></w:r></w:p></w:body></w:document>');
        $zip->close();

        $uploadedDocx = new \Illuminate\Http\UploadedFile($tmpDocx, 'guide.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', null, true);

        $this->actingAs($user)->post('/knowledge-base', [
            'type' => 'pdf',
            'title' => 'DOCX Guide',
            'file' => $uploadedDocx,
        ])->assertRedirect();

        @unlink($tmpDocx);

        $this->assertDatabaseHas('knowledge_sources', [
            'business_id' => $biz->id,
            'title' => 'DOCX Guide',
            'status' => 'indexed',
        ]);
    }

    public function test_per_channel_and_grouped_channel_kb_isolation(): void
    {
        [$biz, $user] = $this->createTenantUser();

        $pageA = \App\Models\ChannelConnection::create([
            'business_id' => $biz->id,
            'channel' => 'messenger',
            'external_account_id' => 'PAGE_A',
            'account_name' => 'Brand A Page',
            'access_token' => 'tok-a',
            'is_active' => true,
        ]);
        $waA = \App\Models\ChannelConnection::create([
            'business_id' => $biz->id,
            'channel' => 'whatsapp',
            'external_account_id' => 'WA_A',
            'account_name' => 'Brand A WhatsApp',
            'access_token' => 'tok-wa',
            'is_active' => true,
        ]);
        $pageB = \App\Models\ChannelConnection::create([
            'business_id' => $biz->id,
            'channel' => 'messenger',
            'external_account_id' => 'PAGE_B',
            'account_name' => 'Brand B Page',
            'access_token' => 'tok-b',
            'is_active' => true,
        ]);

        // Group Page A + WA A into Brand A KB
        $this->actingAs($user)->post('/knowledge-base', [
            'type' => 'text',
            'title' => 'Brand A Pricing',
            'content' => 'Brand A shoe price is 1500 BDT.',
            'target_connection_ids' => [$pageA->id, $waA->id],
        ])->assertRedirect();

        // Separate KB for Page B only
        $this->actingAs($user)->post('/knowledge-base', [
            'type' => 'text',
            'title' => 'Brand B Pricing',
            'content' => 'Brand B dental checkup fee is 800 BDT.',
            'target_connection_ids' => [$pageB->id],
        ])->assertRedirect();

        $kb = app(KnowledgeBaseService::class);

        $chunksA = $kb->retrieveContext($biz, 'shoe price', 4, $pageA->id);
        $this->assertNotEmpty($chunksA);
        $this->assertStringContainsString('Brand A shoe', $chunksA[0]['chunk_text']);
        foreach ($chunksA as $c) {
            $this->assertStringNotContainsString('Brand B', $c['chunk_text']);
        }

        $chunksWaA = $kb->retrieveContext($biz, 'shoe price', 4, $waA->id);
        $this->assertNotEmpty($chunksWaA);
        $this->assertStringContainsString('Brand A shoe', $chunksWaA[0]['chunk_text']);

        $chunksB = $kb->retrieveContext($biz, 'dental checkup', 4, $pageB->id);
        $this->assertNotEmpty($chunksB);
        $this->assertStringContainsString('Brand B dental', $chunksB[0]['chunk_text']);
        foreach ($chunksB as $c) {
            $this->assertStringNotContainsString('Brand A', $c['chunk_text']);
        }
    }
}
