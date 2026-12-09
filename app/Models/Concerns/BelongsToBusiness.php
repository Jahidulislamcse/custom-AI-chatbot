<?php

namespace App\Models\Concerns;

use App\Models\Business;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Auth;

/**
 * Enforces automatic tenant isolation on models scoped by business_id.
 */
trait BelongsToBusiness
{
    public static function bootBelongsToBusiness(): void
    {
        static::addGlobalScope('business', function (Builder $builder) {
            if (Auth::hasUser()) {
                $user = Auth::user();
                if ($user->role !== 'super_admin' && $user->business_id !== null) {
                    $builder->where($builder->getModel()->getTable() . '.business_id', $user->business_id);
                }
            }
        });

        static::creating(function (Model $model) {
            if (empty($model->business_id) && Auth::hasUser()) {
                $user = Auth::user();
                if ($user->business_id !== null) {
                    $model->business_id = $user->business_id;
                }
            }
        });
    }

    public function business(): BelongsTo
    {
        return $this->belongsTo(Business::class);
    }
}
