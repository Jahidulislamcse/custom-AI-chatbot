<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">

        <title inertia>{{ config('app.name', 'Laravel') }}</title>
        @php
            $platformBrand = \Illuminate\Support\Facades\Schema::hasTable('platform_settings')
                ? \App\Models\PlatformSetting::first()
                : null;
        @endphp
        @if(!empty($platformBrand?->favicon_path))
            <link rel="icon" href="{{ $platformBrand->favicon_path }}" />
        @endif

        <!-- Fonts -->
        <link rel="preconnect" href="https://fonts.bunny.net">
        <link href="https://fonts.bunny.net/css?family=figtree:400,500,600&display=swap" rel="stylesheet" />

        <!-- Scripts -->
        <script>
            window.__REVERB_ENABLED__ = {{ config('broadcasting.default') === 'reverb' ? 'true' : 'false' }};
        </script>
        @routes
        @viteReactRefresh
        @vite(['resources/js/app.jsx', "resources/js/Pages/{$page['component']}.jsx"])
        @inertiaHead
    </head>
    <body class="font-sans antialiased">
        @inertia
    </body>
</html>
