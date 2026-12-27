<?php

namespace App\Providers;

use App\Contracts\AiProviderInterface;
use App\Contracts\VectorStoreInterface;
use App\Services\Ai\HybridAiProvider;
use App\Services\KnowledgeBase\DatabaseVectorStore;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->bind(VectorStoreInterface::class, DatabaseVectorStore::class);
        $this->app->bind(AiProviderInterface::class, HybridAiProvider::class);
    }

    public function boot(): void
    {
        //
    }
}
