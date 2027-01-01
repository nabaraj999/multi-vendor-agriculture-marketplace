<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class StaffMember extends Model
{
    public const POSITIONS = ['manager', 'sales', 'packing', 'delivery', 'accountant', 'other'];

    protected $fillable = [
        'cooperative_id', 'name', 'position', 'phone', 'email', 'address', 'citizenship_number',
        'joined_on', 'salary', 'emergency_phone', 'note', 'is_active',
    ];

    protected function casts(): array
    {
        return ['joined_on' => 'date:Y-m-d', 'salary' => 'float', 'is_active' => 'boolean'];
    }
}
