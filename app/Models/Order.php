<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Order extends Model
{
    /** Which status each role may move an order to, by current status. */
    public const NEXT = [
        'cooperative' => [
            'pending' => ['accepted', 'rejected'],
            'accepted' => ['out_for_delivery', 'cancelled'],
            'out_for_delivery' => ['delivered', 'cancelled'],
        ],
        'buyer' => ['pending' => ['cancelled']],
    ];

    protected $fillable = ['buyer_id', 'cooperative_id', 'customer_name', 'phone', 'ward', 'address', 'note', 'total', 'status'];

    protected function casts(): array
    {
        return ['total' => 'float'];
    }

    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    public function events(): HasMany
    {
        return $this->hasMany(OrderEvent::class)->orderBy('id');
    }

    public function cooperative(): BelongsTo
    {
        return $this->belongsTo(Cooperative::class);
    }

    public function actionsFor(User $user): array
    {
        return self::NEXT[$user->role][$this->status] ?? [];
    }
}
