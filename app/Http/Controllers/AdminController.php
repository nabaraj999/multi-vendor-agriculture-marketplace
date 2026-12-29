<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\Cooperative;
use App\Models\Product;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AdminController extends Controller
{
    public function stats()
    {
        $thisMonth = now()->startOfMonth();
        $months = collect(range(11, 0))->map(fn (int $ago) => $thisMonth->copy()->subMonths($ago)->format('Y-m'));
        $joined = User::where('role', '!=', 'admin')
            ->where('created_at', '>=', $thisMonth->copy()->subMonths(11))
            ->get(['role', 'created_at'])
            ->groupBy(fn (User $user) => $user->created_at->format('Y-m'));

        $perCategory = Product::available()->selectRaw('category_id, count(*) as total')
            ->groupBy('category_id')->pluck('total', 'category_id');
        $perCooperative = Product::available()->join('users', 'users.id', '=', 'products.farmer_id')
            ->selectRaw('users.cooperative_id, count(*) as total')
            ->groupBy('users.cooperative_id')->pluck('total', 'cooperative_id');

        return [
            'categories' => Category::orderBy('name')->get(['id', 'name'])
                ->map(fn (Category $category) => ['name' => $category->name, 'total' => (int) ($perCategory[$category->id] ?? 0)])
                ->sortByDesc('total')->values(),
            'signups' => $months->map(fn (string $month) => [
                'month' => $month,
                'farmer' => $joined->get($month)?->where('role', 'farmer')->count() ?? 0,
                'buyer' => $joined->get($month)?->where('role', 'buyer')->count() ?? 0,
            ]),
            'new_this_month' => $joined->get($thisMonth->format('Y-m'))?->countBy('role') ?? (object) [],
            'cooperative_summary' => Cooperative::withCount(['members as farmers_count' => fn (Builder $query) => $query->where('role', 'farmer')])
                ->orderByRaw('approved_at is not null')->orderBy('name')->limit(5)->get()
                ->map(fn (Cooperative $cooperative) => [
                    'id' => $cooperative->id,
                    'name' => $cooperative->name,
                    'district' => $cooperative->district,
                    'approved' => $cooperative->approved_at !== null,
                    'farmers' => $cooperative->farmers_count,
                    'listings' => (int) ($perCooperative[$cooperative->id] ?? 0),
                ]),
            'users' => User::selectRaw('role, count(*) as total')->groupBy('role')->pluck('total', 'role'),
            'pending_cooperatives' => Cooperative::whereNull('approved_at')->count(),
            'cooperatives' => Cooperative::count(),
            'listings' => Product::available()->count(),
            'blocked_listings' => Product::whereNotNull('blocked_at')->count(),
        ];
    }

    public function cooperatives()
    {
        return Cooperative::withCount('members')->orderByRaw('approved_at is not null')->orderBy('name')->get();
    }

    public function approve(Cooperative $cooperative)
    {
        $cooperative->update(['approved_at' => now()]);

        return $cooperative;
    }

    public function users(Request $request)
    {
        $filters = $request->validate([
            'q' => ['nullable', 'string', 'max:100'],
            'role' => ['nullable', 'in:farmer,cooperative,buyer,admin'],
        ]);

        return User::with('cooperative:id,name')
            ->when($filters['role'] ?? null, fn (Builder $query, string $role) => $query->where('role', $role))
            ->when($filters['q'] ?? null, function (Builder $query, string $q) {
                $like = '%'.addcslashes($q, '%_\\').'%';
                $query->where(fn (Builder $w) => $w->where('name', 'like', $like)
                    ->orWhere('email', 'like', $like)
                    ->orWhere('phone', 'like', $like));
            })
            ->latest('id')
            ->paginate(15);
    }

    public function suspend(Request $request, User $user)
    {
        abort_if($user->role === 'admin', 422, 'Administrator accounts cannot be suspended.');
        $data = $request->validate(['suspended' => ['required', 'boolean']]);
        $user->forceFill(['suspended_at' => $data['suspended'] ? now() : null])->save();

        return $user;
    }

    public function storeCategory(Request $request)
    {
        $data = $request->validate(['name' => ['required', 'string', 'max:60', 'unique:categories']]);

        return response()->json(Category::create($data), 201);
    }

    public function updateCategory(Request $request, Category $category)
    {
        $category->update($request->validate([
            'name' => ['required', 'string', 'max:60', Rule::unique('categories')->ignore($category)],
        ]));

        return $category;
    }

    public function destroyCategory(Category $category)
    {
        abort_if(Product::where('category_id', $category->id)->exists(), 422, 'This category has listings, so it cannot be deleted.');
        $category->delete();

        return response()->noContent();
    }

    public function products()
    {
        return Product::with(['category:id,name', 'farmer:id,name,cooperative_id', 'farmer.cooperative:id,name'])
            ->latest('id')
            ->paginate(15);
    }

    public function block(Request $request, Product $product)
    {
        $data = $request->validate(['blocked' => ['required', 'boolean']]);
        $product->forceFill(['blocked_at' => $data['blocked'] ? now() : null])->save();

        return $product;
    }
}
