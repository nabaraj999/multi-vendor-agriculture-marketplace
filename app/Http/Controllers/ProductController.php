<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

/** Listing management for farmers and cooperative staff. */
class ProductController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        abort_if($user->role === 'cooperative' && ! $user->isApprovedStaff(), 403, 'Your shop is awaiting approval.');

        return Product::with(['category:id,name', 'farmer:id,name,verified_at,suspended_at'])
            ->when($user->role === 'farmer', fn (Builder $q) => $q->where('farmer_id', $user->id))
            ->when($user->role === 'cooperative', fn (Builder $q) => $q
                ->whereHas('farmer', fn (Builder $f) => $f->where('cooperative_id', $user->cooperative_id)))
            ->latest('id')
            ->get();
    }

    public function store(Request $request)
    {
        $user = $request->user();
        $data = $this->validated($request);

        if ($user->role === 'farmer') {
            $data['farmer_id'] = $user->id;
        } else {
            abort_unless($user->isApprovedStaff(), 403, 'Your shop is awaiting approval.');
            $data += $request->validate([
                'farmer_id' => ['required', Rule::exists(User::class, 'id')
                    ->where('role', 'farmer')
                    ->where('cooperative_id', $user->cooperative_id)
                    ->whereNotNull('verified_at')],
            ]);
        }

        $product = Product::create($data + ['listed_by_id' => $user->id]);
        $this->savePhoto($request, $product);

        return response()->json($product, 201);
    }

    public function update(Request $request, Product $product)
    {
        abort_unless($product->isManageableBy($request->user()), 403);
        $product->update($this->validated($request));
        $this->savePhoto($request, $product);

        return $product;
    }

    public function destroy(Request $request, Product $product)
    {
        abort_unless($product->isManageableBy($request->user()), 403);
        $product->delete();
        if ($product->image_path) {
            Storage::disk('public')->delete($product->image_path);
        }

        return response()->noContent();
    }

    private function savePhoto(Request $request, Product $product): void
    {
        if (! $request->hasFile('image')) {
            return;
        }

        $old = $product->image_path;
        $product->forceFill(['image_path' => $request->file('image')->store('products', 'public')])->save();
        if ($old) {
            Storage::disk('public')->delete($old);
        }
    }

    private function validated(Request $request): array
    {
        $request->validate(['image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048']]);

        return $request->validate([
            'category_id' => ['required', 'exists:categories,id'],
            'name' => ['required', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:1000'],
            'unit' => ['required', 'in:kg,quintal,dozen,bundle,piece,litre'],
            'quantity' => ['required', 'numeric', 'min:0', 'max:1000000'],
            'price' => ['required', 'numeric', 'gt:0', 'max:1000000'],
            'harvest_date' => ['nullable', 'date'],
            'is_active' => ['boolean'],
        ]);
    }
}
