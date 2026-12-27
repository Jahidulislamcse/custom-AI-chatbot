<?php

namespace App\Services\KnowledgeBase;

use Illuminate\Support\Facades\Storage;
use RuntimeException;
use Smalot\PdfParser\Parser;

class PdfExtractorService
{
    public const MAX_BYTES = 10 * 1024 * 1024; // 10 MB

    public function extractFromStorage(string $filePath): string
    {
        if (! Storage::disk('local')->exists($filePath)) {
            throw new RuntimeException('PDF file not found in storage.');
        }

        if (Storage::disk('local')->size($filePath) > self::MAX_BYTES) {
            throw new RuntimeException('PDF exceeds maximum allowed size of 10 MB.');
        }

        $absolutePath = Storage::disk('local')->path($filePath);
        $parser = new Parser();
        $pdf = $parser->parseFile($absolutePath);
        $text = trim($pdf->getText());

        if ($text === '') {
            throw new RuntimeException('No extractable text found in PDF.');
        }

        return $text;
    }
}
