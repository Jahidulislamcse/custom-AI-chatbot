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
        $ext = strtolower(pathinfo($absolutePath, PATHINFO_EXTENSION));

        $text = match ($ext) {
            'docx' => $this->extractDocx($absolutePath),
            'doc' => $this->extractLegacyDoc($absolutePath),
            default => trim((new Parser())->parseFile($absolutePath)->getText()),
        };

        if ($text === '') {
            throw new RuntimeException('No extractable text found in document.');
        }

        return $text;
    }

    private function extractDocx(string $absolutePath): string
    {
        if (! class_exists(\ZipArchive::class)) {
            throw new RuntimeException('PHP ZipArchive extension is required to read DOCX files.');
        }

        $zip = new \ZipArchive();
        if ($zip->open($absolutePath) !== true) {
            throw new RuntimeException('Could not open DOCX file.');
        }

        $xml = $zip->getFromName('word/document.xml');
        $zip->close();

        if ($xml === false) {
            throw new RuntimeException('Invalid DOCX structure.');
        }

        $xml = str_replace(['</w:p>', '</w:tr>', '<w:br/>', '<w:tab/>'], ["\n", "\n", "\n", "\t"], $xml);
        $plain = html_entity_decode(strip_tags($xml), ENT_QUOTES | ENT_XML1, 'UTF-8');

        return trim((string) preg_replace("/\n{3,}/", "\n\n", $plain));
    }

    private function extractLegacyDoc(string $absolutePath): string
    {
        $raw = file_get_contents($absolutePath);
        if ($raw === false) {
            return '';
        }

        // Extract readable UTF-16LE / ASCII text runs from binary .doc
        $ascii = preg_replace('/[^\x20-\x7E\r\n\t]/', ' ', $raw) ?? '';
        $ascii = trim((string) preg_replace('/\s{2,}/', ' ', $ascii));

        return $ascii;
    }
}
