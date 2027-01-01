<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Cooperative extends Model
{
    /** Wards in Godawari Municipality, the area this system serves. */
    public const WARDS = 14;

    protected $fillable = [
        'name', 'district', 'phone', 'registration_number', 'ward', 'address', 'farmer_count',
        'latitude', 'longitude', 'map_url',
        'pan_number', 'registration_date', 'chairperson_name', 'approved_by',
        'approved_at', 'rejected_at', 'rejection_reason',
    ];

    protected function casts(): array
    {
        return ['approved_at' => 'datetime', 'rejected_at' => 'datetime', 'registration_date' => 'date:Y-m-d', 'latitude' => 'float', 'longitude' => 'float'];
    }

/** What the administrator must confirm before approving. */
    public const CHECKS = ['registration', 'pan', 'documents', 'phone', 'location'];

    public function documents(): HasMany
    {
        return $this->hasMany(CooperativeDocument::class);
    }

    public function members(): HasMany
    {
        return $this->hasMany(User::class);
    }
}
