<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** A job, training or notice open to people in Godawari. */
class Vacancy extends Model
{
    public const TYPES = ['job', 'training', 'notice'];

    protected $fillable = ['cooperative_id', 'posted_by', 'type', 'title', 'description', 'location', 'openings', 'deadline', 'contact_phone'];

    protected function casts(): array
    {
        return ['deadline' => 'date:Y-m-d'];
    }

    public function cooperative(): BelongsTo
    {
        return $this->belongsTo(Cooperative::class);
    }

    /** Still before the last date, and posted by the administrator or an approved shop. */
    public function scopeOpen(Builder $query): void
    {
        $query->whereDate('deadline', '>=', today())
            ->where(fn (Builder $q) => $q->whereNull('cooperative_id')
                ->orWhereHas('cooperative', fn (Builder $c) => $c->whereNotNull('approved_at')));
    }
}
