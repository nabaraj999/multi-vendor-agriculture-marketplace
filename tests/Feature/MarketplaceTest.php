<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Cooperative;
use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MarketplaceTest extends TestCase
{
    use RefreshDatabase;

    private function cooperative(string $name = 'Coop A', bool $approved = true): Cooperative
    {
        return Cooperative::create([
            'name' => $name, 'district' => 'Lalitpur', 'phone' => '9800000000',
            'approved_at' => $approved ? now() : null,
        ]);
    }

    private function user(string $role, ?Cooperative $cooperative = null, bool $verified = true): User
    {
        return User::create([
            'name' => $role, 'email' => uniqid().'@example.com', 'phone' => '9800000001',
            'password' => 'password', 'role' => $role, 'cooperative_id' => $cooperative?->id,
            'verified_at' => $verified ? now() : null,
        ]);
    }

    private function listing(array $overrides = []): array
    {
        return $overrides + [
            'category_id' => Category::firstOrCreate(['name' => 'Vegetables'])->id,
            'name' => 'Tomato', 'unit' => 'kg', 'quantity' => 10, 'price' => 50,
        ];
    }

    private function registration(array $overrides): array
    {
        return $overrides + [
            'name' => 'New', 'email' => 'new@example.com', 'phone' => '9800000002',
            'password' => 'password123', 'password_confirmation' => 'password123',
        ];
    }

    public function test_nobody_can_register_as_admin(): void
    {
        $this->postJson('/api/register', $this->registration(['role' => 'admin']))
            ->assertJsonValidationErrors('role');
    }

    public function test_cooperative_registration_stays_pending_until_approved(): void
    {
        $this->postJson('/api/register', $this->registration([
            'role' => 'cooperative', 'cooperative_name' => 'New Coop', 'district' => 'Kavre',
        ]))->assertCreated()->assertJsonPath('user.cooperative.approved_at', null);

        $this->getJson('/api/farmers')->assertForbidden();

        $this->actingAs($this->user('admin'))
            ->postJson('/api/admin/cooperatives/'.Cooperative::first()->id.'/approve')
            ->assertOk();
    }

    public function test_farmer_listing_is_public_only_after_verification(): void
    {
        $coop = $this->cooperative();
        $farmer = $this->user('farmer', $coop, verified: false);

        $this->actingAs($farmer)->postJson('/api/my-products', $this->listing())->assertCreated();
        $this->getJson('/api/products')->assertJsonCount(0, 'data');
        $this->getJson('/api/my-products')->assertJsonPath('0.farmer.verified_at', null);

        $this->actingAs($this->user('cooperative', $coop))->postJson("/api/farmers/{$farmer->id}/verify")->assertOk();
        $this->getJson('/api/products?q=toma')->assertJsonCount(1, 'data')->assertJsonMissingPath('data.0.farmer.phone');
    }

    public function test_staff_can_only_list_for_their_own_farmers(): void
    {
        $coop = $this->cooperative();
        $staff = $this->user('cooperative', $coop);
        $mine = $this->user('farmer', $coop);
        $other = $this->user('farmer', $this->cooperative('Coop B'));

        $this->actingAs($staff)->postJson('/api/my-products', $this->listing(['farmer_id' => $mine->id]))->assertCreated();
        $this->actingAs($staff)->postJson('/api/my-products', $this->listing(['farmer_id' => $other->id]))
            ->assertJsonValidationErrors('farmer_id');
        $this->actingAs($staff)->postJson("/api/farmers/{$other->id}/verify")->assertForbidden();
    }

    public function test_admin_can_suspend_users_and_block_listings(): void
    {
        $farmer = $this->user('farmer', $this->cooperative());
        $product = Product::create($this->listing(['farmer_id' => $farmer->id, 'listed_by_id' => $farmer->id]));
        $admin = $this->user('admin');

        $this->actingAs($admin)->postJson("/api/admin/products/{$product->id}/block", ['blocked' => true])->assertOk();
        $this->getJson('/api/products')->assertJsonCount(0, 'data');
        $this->actingAs($admin)->postJson("/api/admin/products/{$product->id}/block", ['blocked' => false])->assertOk();

        $this->actingAs($admin)->postJson("/api/admin/users/{$farmer->id}/suspend", ['suspended' => true])->assertOk();
        $this->getJson('/api/products')->assertJsonCount(0, 'data');
        $this->actingAs($farmer->fresh())->getJson('/api/my-products')->assertForbidden();

        $this->actingAs($admin)->postJson("/api/admin/users/{$admin->id}/suspend", ['suspended' => true])->assertStatus(422);
        $this->actingAs($admin)->deleteJson("/api/admin/categories/{$product->category_id}")->assertStatus(422);
    }

    public function test_admin_stats_summarise_real_records(): void
    {
        $farmer = $this->user('farmer', $this->cooperative());
        Product::create($this->listing(['farmer_id' => $farmer->id, 'listed_by_id' => $farmer->id]));

        $this->actingAs($this->user('admin'))->getJson('/api/admin/stats')->assertOk()
            ->assertJsonPath('categories.0', ['name' => 'Vegetables', 'total' => 1])
            ->assertJsonCount(12, 'signups')
            ->assertJsonPath('signups.11.farmer', 1)
            ->assertJsonPath('new_this_month.farmer', 1)
            ->assertJsonPath('cooperative_summary.0.farmers', 1)
            ->assertJsonPath('cooperative_summary.0.listings', 1);
    }

    public function test_non_admins_cannot_reach_admin_endpoints(): void
    {
        $this->actingAs($this->user('buyer'))->getJson('/api/admin/stats')->assertForbidden();
    }

    public function test_listings_cannot_be_changed_by_others(): void
    {
        $coop = $this->cooperative();
        $owner = $this->user('farmer', $coop);
        $product = Product::create($this->listing(['farmer_id' => $owner->id, 'listed_by_id' => $owner->id]));

        $this->actingAs($this->user('farmer', $coop))->deleteJson("/api/my-products/{$product->id}")->assertForbidden();
        $this->actingAs($this->user('buyer'))->deleteJson("/api/my-products/{$product->id}")->assertForbidden();
        $this->actingAs($owner)->deleteJson("/api/my-products/{$product->id}")->assertNoContent();
    }
}
