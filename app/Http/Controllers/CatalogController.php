<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\Cooperative;
use App\Models\Product;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;

/** Public, read-only endpoints. */
class CatalogController extends Controller
{
    public function categories()
    {
        return Category::orderBy('name')->get(['id', 'name']);
    }

    public function cooperatives()
    {
        return Cooperative::whereNotNull('approved_at')->orderBy('name')->get(['id', 'name', 'district']);
    }

    public function products(Request $request)
    {
        $filters = $request->validate([
            'q' => ['nullable', 'string', 'max:100'],
            'category_id' => ['nullable', 'integer'],
            'district' => ['nullable', 'string', 'max:60'],
            'sort' => ['nullable', 'in:newest,price_asc,price_desc'],
        ]);

        [$column, $direction] = match ($filters['sort'] ?? 'newest') {
            'price_asc' => ['price', 'asc'],
            'price_desc' => ['price', 'desc'],
            default => ['id', 'desc'],
        };

        return Product::available()
            // Buyers contact the cooperative, so farmer phone and email are not exposed.
            ->with(['category:id,name', 'farmer:id,name,cooperative_id', 'farmer.cooperative:id,name,district,phone'])
            ->when($filters['q'] ?? null, fn (Builder $query, string $q) => $query->where('name', 'like', '%'.addcslashes($q, '%_\\').'%'))
            ->when($filters['category_id'] ?? null, fn (Builder $query, $id) => $query->where('category_id', $id))
            ->when($filters['district'] ?? null, fn (Builder $query, string $district) => $query
                ->whereHas('farmer.cooperative', fn (Builder $c) => $c->where('district', $district)))
            ->orderBy($column, $direction)
            ->paginate(12);
    }
}
