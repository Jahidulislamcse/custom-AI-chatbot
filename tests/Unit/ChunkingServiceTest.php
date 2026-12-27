<?php

namespace Tests\Unit;

use App\Services\KnowledgeBase\ChunkingService;
use PHPUnit\Framework\TestCase;

class ChunkingServiceTest extends TestCase
{
    public function test_splits_long_text_with_overlap_and_handles_empty(): void
    {
        $chunker = new ChunkingService();

        $this->assertSame([], $chunker->split('   '));

        $short = 'Delivery inside Dhaka takes 24 hours.';
        $this->assertSame([$short], $chunker->split($short, 100, 20));

        $long = str_repeat('Laravel AI Chatbot SaaS supports Messenger and Instagram. ', 15);
        $chunks = $chunker->split($long, 150, 30);

        $this->assertGreaterThan(2, count($chunks));
        foreach ($chunks as $chunk) {
            $this->assertLessThanOrEqual(150, mb_strlen($chunk));
        }
    }
}
