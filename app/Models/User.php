<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;

class User extends Authenticatable
{
    use HasFactory;

    protected $fillable = ['name', 'email', 'phone', 'password', 'role', 'cooperative_id', 'verified_at'];

    protected $hidden = ['password', 'remember_token'];

    protected function casts(): array
    {
        return ['verified_at' => 'datetime', 'suspended_at' => 'datetime', 'password' => 'hashed'];
    }

    public function cooperative(): BelongsTo
    {
        return $this->belongsTo(Cooperative::class);
    }

    public function products(): HasMany
    {
        return $this->hasMany(Product::class, 'farmer_id');
    }

    /** True for staff whose cooperative has been approved by an administrator. */
    public function isApprovedStaff(): bool
    {
        return $this->role === 'cooperative' && $this->cooperative?->approved_at !== null;
    }
}
