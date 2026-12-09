<?php

namespace App\Models;

use App\Models\Concerns\BelongsToBusiness;
use Illuminate\Database\Eloquent\Model;

class ChannelConnection extends Model
{
    use BelongsToBusiness;

    protected $fillable = [
        'business_id',
        'channel',
        'external_account_id',
        'account_name',
        'access_token',
        'is_active',
    ];

    protected $hidden = [
        'access_token',
    ];

    protected function casts(): array
    {
        return [
            'access_token' => 'encrypted',
            'is_active' => 'boolean',
        ];
    }
}
