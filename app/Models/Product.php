<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Product extends Model
{
    protected $fillable = [
        'farmer_id', 'listed_by_id', 'category_id', 'name', 'description',
        'unit', 'quantity', 'price', 'harvest_date', 'is_active',
    ];

    protected $appends = ['image_url'];

    /** Relative, so it works on whatever host and port serves the site. */
    public function getImageUrlAttribute(): ?string
    {
        return $this->image_path ? '/storage/'.$this->image_path : null;
    }

    protected function casts(): array
    {
        return [
            'quantity' => 'float',
            'price' => 'float',
            'harvest_date' => 'date:Y-m-d',
            'is_active' => 'boolean',
            'blocked_at' => 'datetime',
        ];
    }

    public function farmer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'farmer_id');
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    /** Listings the public may see. */
    public function scopeAvailable(Builder $query): void
    {
        $query->where('is_active', true)
            ->where('quantity', '>', 0)
            ->whereNull('blocked_at')
            ->whereHas('farmer', fn (Builder $q) => $q->whereNotNull('verified_at')->whereNull('suspended_at'));
    }

    public function isManageableBy(User $user): bool
    {
        if ($user->role === 'farmer') {
            return $this->farmer_id === $user->id;
        }

        return $user->isApprovedStaff() && $this->farmer->cooperative_id === $user->cooperative_id;
    }
}
