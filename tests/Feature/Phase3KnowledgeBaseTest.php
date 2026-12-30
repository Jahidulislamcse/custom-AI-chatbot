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

        // Blocked before creating/selecting a Business
        $this->actingAs($user)->post('/knowledge-base', [
            'type' => 'faq',
            'title' => 'Blocked Without Business',
            'question' => 'Test?',
            'answer' => 'Blocked.',
        ])->assertSessionHasErrors('tenant_brand_id');

        $brand = \App\Models\TenantBrand::create(['business_id' => $business->id, 'name' => 'Main Biz']);

        $this->actingAs($user)->post('/knowledge-base', [
            'type' => 'faq',
            'title' => 'Delivery Policy',
            'question' => 'How much is Dhaka delivery?',
            'answer' => 'Inside Dhaka delivery is 60 BDT.',
            'tenant_brand_id' => $brand->id,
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
        $brandA = \App\Models\TenantBrand::create(['business_id' => $bizA->id, 'name' => 'Biz A']);
        $brandB = \App\Models\TenantBrand::create(['business_id' => $bizB->id, 'name' => 'Biz B']);

        $this->actingAs($userA)->post('/knowledge-base', [
            'type' => 'faq',
            'title' => 'Pricing A',
            'question' => 'What is the price of Alpha?',
            'answer' => 'Alpha costs 5000 BDT.',
            'tenant_brand_id' => $brandA->id,
        ])->assertRedirect();

        $this->actingAs($userB)->post('/knowledge-base', [
            'type' => 'faq',
            'title' => 'Pricing B',
            'question' => 'What is the price of Beta?',
            'answer' => 'Beta costs 9000 BDT.',
            'tenant_brand_id' => $brandB->id,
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
        $brand = \App\Models\TenantBrand::create(['business_id' => $biz->id, 'name' => 'Docx Biz']);

        $this->actingAs($user)->post('/knowledge-base', [
            'type' => 'faq',
            'title' => 'Multi Banglish FAQs',
            'tenant_brand_id' => $brand->id,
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
            'tenant_brand_id' => $brand->id,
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

        // Group Page A + WA A into Brand A via TenantBrand
        $brandA = \App\Models\TenantBrand::create(['business_id' => $biz->id, 'name' => 'Brand A']);
        $brandB = \App\Models\TenantBrand::create(['business_id' => $biz->id, 'name' => 'Brand B']);
        $pageA->update(['tenant_brand_id' => $brandA->id]);
        $waA->update(['tenant_brand_id' => $brandA->id]);
        $pageB->update(['tenant_brand_id' => $brandB->id]);

        $this->actingAs($user)->post('/knowledge-base', [
            'type' => 'text',
            'title' => 'Brand A Pricing',
            'content' => 'Brand A shoe price is 1500 BDT.',
            'tenant_brand_id' => $brandA->id,
            'target_connection_ids' => [$pageA->id, $waA->id],
        ])->assertRedirect();

        // Separate KB for Page B only
        $this->actingAs($user)->post('/knowledge-base', [
            'type' => 'text',
            'title' => 'Brand B Pricing',
            'content' => 'Brand B dental checkup fee is 800 BDT.',
            'tenant_brand_id' => $brandB->id,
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

    public function test_tenant_businesses_enforce_plan_limit_and_scope_channels_and_kb(): void
    {
        $plan = Plan::create([
            'name' => 'Starter 2 Biz',
            'slug' => 'starter-2-biz',
            'price_bdt' => 1500,
            'monthly_message_limit' => 1000,
            'max_kb_sources' => 20,
            'max_agents' => 2,
            'max_businesses' => 2,
        ]);
        $biz = Business::create(['name' => 'Tenant Account']);
        Subscription::create(['business_id' => $biz->id, 'plan_id' => $plan->id, 'status' => 'active']);
        $owner = User::factory()->create(['business_id' => $biz->id, 'role' => 'tenant_admin']);

        $fb1 = \App\Models\ChannelConnection::create([
            'business_id' => $biz->id,
            'channel' => 'messenger',
            'external_account_id' => 'FB_1',
            'account_name' => 'Shop One FB',
            'access_token' => 't1',
            'is_active' => true,
        ]);
        $wa1 = \App\Models\ChannelConnection::create([
            'business_id' => $biz->id,
            'channel' => 'whatsapp',
            'external_account_id' => 'WA_1',
            'account_name' => 'Shop One WA',
            'access_token' => 't2',
            'is_active' => true,
        ]);
        $ig2 = \App\Models\ChannelConnection::create([
            'business_id' => $biz->id,
            'channel' => 'instagram',
            'external_account_id' => 'IG_2',
            'account_name' => 'Clinic Two IG',
            'access_token' => 't3',
            'is_active' => true,
        ]);

        // Create Business 1 (with FB1 + WA1) and Business 2 (with IG2)
        $this->actingAs($owner)->post('/businesses', [
            'name' => 'Shop One',
            'channel_ids' => [$fb1->id, $wa1->id],
        ])->assertRedirect();

        $this->actingAs($owner)->post('/businesses', [
            'name' => 'Clinic Two',
            'channel_ids' => [$ig2->id],
        ])->assertRedirect();

        // 3rd Business blocked by max_businesses = 2
        $this->actingAs($owner)->post('/businesses', [
            'name' => 'Blocked Third',
        ])->assertSessionHasErrors('quota');

        $brand1 = \App\Models\TenantBrand::where('business_id', $biz->id)->where('name', 'Shop One')->firstOrFail();
        $brand2 = \App\Models\TenantBrand::where('business_id', $biz->id)->where('name', 'Clinic Two')->firstOrFail();

        // Train KB for Business 1 and Business 2 separately
        $this->actingAs($owner)->post('/knowledge-base', [
            'type' => 'text',
            'title' => 'Shop One Catalog',
            'content' => 'Shop One sells leather jackets for 4500 BDT.',
            'tenant_brand_id' => $brand1->id,
        ])->assertRedirect();

        $this->actingAs($owner)->post('/knowledge-base', [
            'type' => 'text',
            'title' => 'Clinic Two Services',
            'content' => 'Clinic Two offers dental scaling for 1200 BDT.',
            'tenant_brand_id' => $brand2->id,
        ])->assertRedirect();

        $kb = app(KnowledgeBaseService::class);

        // Both FB1 and WA1 under Business 1 receive Shop One KB, never Clinic Two
        foreach ([$fb1->id, $wa1->id] as $cid) {
            $res = $kb->retrieveContext($biz, 'leather jacket', 4, $cid);
            $this->assertNotEmpty($res);
            $this->assertStringContainsString('Shop One', $res[0]['chunk_text']);
            foreach ($res as $c) {
                $this->assertStringNotContainsString('Clinic Two', $c['chunk_text']);
            }
        }

        // IG2 under Business 2 receives Clinic Two KB, never Shop One
        $res2 = $kb->retrieveContext($biz, 'dental scaling', 4, $ig2->id);
        $this->assertNotEmpty($res2);
        $this->assertStringContainsString('Clinic Two', $res2[0]['chunk_text']);
        foreach ($res2 as $c) {
            $this->assertStringNotContainsString('Shop One', $c['chunk_text']);
        }
    }
}
