<?php

use Illuminate\Support\Facades\Broadcast;

Broadcast::channel('App.Models.User.{id}', function ($user, $id) {
    return (string) $user->id === (string) $id;
});

Broadcast::channel('business.{businessId}.notifications', function ($user, $businessId) {
    return (int) $user->business_id === (int) $businessId || $user->role === 'super_admin';
});

Broadcast::channel('business.{businessId}.inbox', function ($user, $businessId) {
    return (int) $user->business_id === (int) $businessId || $user->role === 'super_admin';
});
