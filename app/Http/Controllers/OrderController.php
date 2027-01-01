<?php

namespace App\Http\Controllers;

use App\Models\Cooperative;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use App\Support\Rules;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/** Cash on delivery orders: buyers place them, cooperatives fulfil them. */
class OrderController extends Controller
{
    public function index(Request $request)
    {
        $user = $this->party($request);

        $orders = Order::with(['items.product:id,name,image_path,category_id', 'items.product.category:id,name', 'events', 'cooperative:id,name,phone'])
            ->when($user->role === 'buyer', fn (Builder $q) => $q->where('buyer_id', $user->id))
            ->when($user->role === 'cooperative', fn (Builder $q) => $q->where('cooperative_id', $user->cooperative_id))
            ->latest('id')
            ->paginate(15);

        $orders->getCollection()->each(fn (Order $order) => $order->setAttribute('actions', $order->actionsFor($user)));

        return $orders;
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'customer_name' => ['required', 'string', 'max:100'],
            'phone' => ['required', 'string', Rules::PHONE],
            'ward' => ['required', 'integer', 'between:1,'.Cooperative::WARDS],
            'address' => ['required', 'string', 'max:150'],
            'note' => ['nullable', 'string', 'max:300'],
            'items' => ['required', 'array', 'max:50'],
            'items.*.product_id' => ['required', 'integer', 'distinct'],
            'items.*.quantity' => ['required', 'numeric', 'decimal:0,2', 'gt:0'],
            // The price the buyer saw, so a changed price is never charged silently.
            'items.*.price' => ['required', 'numeric'],
        ], Rules::messages());

        $orders = DB::transaction(function () use ($data, $request) {
            $wanted = collect($data['items'])->keyBy('product_id');
            // Locked so two buyers cannot take the same stock.
            $products = Product::available()->with('farmer:id,cooperative_id')
                ->whereIn('id', $wanted->keys())->orderBy('id')->lockForUpdate()->get();

            if ($products->count() !== $wanted->count()) {
                $this->fail('Something in your basket is no longer on sale. Please check your basket.');
            }

            foreach ($products as $product) {
                $item = $wanted[$product->id];
                if ($item['quantity'] > $product->quantity) {
                    $this->fail("Only {$product->quantity} {$product->unit} of {$product->name} is left.");
                }
                if (abs($item['price'] - $product->price) > 0.001) {
                    $this->fail("The price of {$product->name} has changed. Please check your basket.");
                }
            }

            return $products->groupBy(fn (Product $p) => $p->farmer->cooperative_id)
                ->map(function ($group, $cooperativeId) use ($data, $request, $wanted) {
                    $order = Order::create([
                        'buyer_id' => $request->user()->id,
                        'cooperative_id' => $cooperativeId,
                        'total' => $group->sum(fn (Product $p) => round($p->price * $wanted[$p->id]['quantity'], 2)),
                    ] + collect($data)->except('items')->all());

                    foreach ($group as $product) {
                        $quantity = $wanted[$product->id]['quantity'];
                        $order->items()->create([
                            'product_id' => $product->id, 'name' => $product->name, 'unit' => $product->unit,
                            'price' => $product->price, 'quantity' => $quantity,
                        ]);
                        $product->update(['quantity' => round($product->quantity - $quantity, 2)]);
                    }
                    $order->events()->create(['status' => 'pending']);

                    return $order;
                })->values();
        });

        return response()->json($orders, 201);
    }

    public function status(Request $request, Order $order)
    {
        $user = $this->party($request);
        abort_unless($user->role === 'buyer'
            ? $order->buyer_id === $user->id
            : $order->cooperative_id === $user->cooperative_id, 403);
        $status = $request->validate(['status' => ['required', 'string']])['status'];

        DB::transaction(function () use ($order, $user, $status) {
            $order = Order::lockForUpdate()->findOrFail($order->id);
            abort_unless(in_array($status, $order->actionsFor($user), true), 422, 'This order can no longer be changed that way.');

            $order->update(['status' => $status]);
            $order->events()->create(['status' => $status]);

            // Return the stock, unless the listing is gone or now uses another unit.
            if (in_array($status, ['rejected', 'cancelled'], true)) {
                foreach ($order->items as $item) {
                    Product::where('id', $item->product_id)->where('unit', $item->unit)->increment('quantity', $item->quantity);
                }
            }
        });

        return $order->refresh();
    }

    private function party(Request $request): User
    {
        $user = $request->user();
        abort_if($user->role === 'cooperative' && ! $user->isApprovedStaff(), 403, 'Your shop is awaiting approval.');

        return $user;
    }

    private function fail(string $message): never
    {
        throw ValidationException::withMessages(['items' => $message]);
    }
}
