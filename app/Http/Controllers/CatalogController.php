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
        $listings = Product::available()->join('users', 'users.id', '=', 'products.farmer_id')
            ->selectRaw('users.cooperative_id, count(*) as total')
            ->groupBy('users.cooperative_id')->pluck('total', 'cooperative_id');

        return $this->approvedShops()->orderBy('name')->get()
            ->each(fn (Cooperative $shop) => $shop->setAttribute('products_count', (int) ($listings[$shop->id] ?? 0)));
    }

    public function cooperative(int $id)
    {
        return $this->approvedShops()->findOrFail($id);
    }

    /** Only what a shopper needs: no documents, PAN or registration details. */
    private function approvedShops(): Builder
    {
        return Cooperative::whereNotNull('approved_at')
            ->select('id', 'name', 'district', 'ward', 'address', 'phone', 'latitude', 'longitude');
    }

    public function products(Request $request)
    {
        $filters = $request->validate([
            'q' => ['nullable', 'string', 'max:100'],
            'category_id' => ['nullable', 'integer'],
            'district' => ['nullable', 'string', 'max:60'],
            'sort' => ['nullable', 'in:newest,price_asc,price_desc'],
            'cooperative_id' => ['nullable', 'integer'],
            'min_price' => ['nullable', 'numeric'],
            'max_price' => ['nullable', 'numeric'],
            // Used by the basket to refresh what it holds.
            'ids' => ['nullable', 'array', 'max:50'],
            'ids.*' => ['integer'],
        ]);

        [$column, $direction] = match ($filters['sort'] ?? 'newest') {
            'price_asc' => ['price', 'asc'],
            'price_desc' => ['price', 'desc'],
            default => ['id', 'desc'],
        };

        return $this->publicProducts()
            ->when($filters['ids'] ?? null, fn (Builder $query, array $ids) => $query->whereIn('id', $ids))
            ->when($filters['cooperative_id'] ?? null, fn (Builder $query, $id) => $query
                ->whereHas('farmer', fn (Builder $f) => $f->where('cooperative_id', $id)))
            ->when($filters['min_price'] ?? null, fn (Builder $query, $price) => $query->where('price', '>=', $price))
            ->when($filters['max_price'] ?? null, fn (Builder $query, $price) => $query->where('price', '<=', $price))
            ->when($filters['q'] ?? null, fn (Builder $query, string $q) => $query->where('name', 'like', '%'.addcslashes($q, '%_\\').'%'))
            ->when($filters['category_id'] ?? null, fn (Builder $query, $id) => $query->where('category_id', $id))
            ->when($filters['district'] ?? null, fn (Builder $query, string $district) => $query
                ->whereHas('farmer.cooperative', fn (Builder $c) => $c->where('district', $district)))
            ->orderBy($column, $direction)
            ->paginate(isset($filters['ids']) ? 50 : 12);
    }

    public function product(int $id)
    {
        return $this->publicProducts()->findOrFail($id);
    }

    private function publicProducts(): Builder
    {
        // Buyers contact the cooperative, so farmer phone and email are not exposed.
        return Product::available()
            ->with(['category:id,name', 'farmer:id,name,cooperative_id', 'farmer.cooperative:id,name,district,ward,phone']);
    }
}
