<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Cooperative;
use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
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

    private function application(array $overrides = []): array
    {
        Storage::fake('local');
        $file = fn (string $name, string $mime) => UploadedFile::fake()->create($name, 10, $mime);

        return $this->registration($overrides + [
            'role' => 'cooperative', 'cooperative_name' => 'New Coop', 'registration_number' => 'R-1',
            'ward' => 3, 'address' => 'Godawari',
            'latitude' => 27.5977, 'longitude' => 85.3737,
            'pan_number' => '123456789',
            'documents' => [
                'registration_certificate' => $file('r.pdf', 'application/pdf'),
                'pan_certificate' => $file('p.pdf', 'application/pdf'),
                'contact_citizenship' => $file('c.jpg', 'image/jpeg'),
                'office_photo' => $file('o.jpg', 'image/jpeg'),
            ],
        ]);
    }

    private function checks(): array
    {
        return ['checks' => Cooperative::CHECKS];
    }

    private function registration(array $overrides): array
    {
        return $overrides + [
            'name' => 'New', 'email' => 'new@example.com', 'phone' => '9800000002',
            'password' => 'Password123', 'password_confirmation' => 'Password123',
        ];
    }

    public function test_nobody_can_register_as_admin(): void
    {
        $this->postJson('/api/register', $this->registration(['role' => 'admin']))
            ->assertJsonValidationErrors('role');
    }

    public function test_registration_rejects_badly_formed_details(): void
    {
        foreach ([
            'phone' => ['12345', '9500000000', '98000000001', '98-00000000'],
            'email' => ['name', 'name@host'],
            'password' => ['password123', 'PASSWORD123', 'Password', 'Pa1'],
        ] as $field => $values) {
            foreach ($values as $value) {
                $this->postJson('/api/register', $this->registration(['role' => 'buyer', $field => $value, 'password_confirmation' => $field === 'password' ? $value : 'Password123']))
                    ->assertJsonValidationErrors($field);
            }
            $this->app['cache']->flush(); // Registration is rate limited.
        }

        $this->postJson('/api/register', $this->application(['registration_number' => 'abc', 'pan_number' => '12345678']))
            ->assertJsonValidationErrors(['registration_number', 'pan_number']);
        $this->postJson('/api/register', $this->application(['registration_number' => '१२३/०७४-७५', 'phone' => '015500000']))->assertCreated();
    }

    public function test_cooperative_registration_stays_pending_until_approved(): void
    {
        $this->postJson('/api/register', $this->application())
            ->assertCreated()->assertJsonPath('user.cooperative.approved_at', null);

        $this->getJson('/api/farmers')->assertForbidden();

        $cooperative = Cooperative::first();
        $document = $cooperative->documents()->first();
        $this->assertCount(4, $cooperative->documents);
        Storage::disk('local')->assertExists($document->path);
        // Applicants cannot read the documents back, only administrators.
        $this->getJson("/api/admin/documents/{$document->id}")->assertForbidden();

        $this->actingAs($this->user('admin'))->get("/api/admin/documents/{$document->id}")->assertOk();
        $this->postJson("/api/admin/cooperatives/{$cooperative->id}/approve", ['checks' => ['phone']])->assertJsonValidationErrors('checks');
        $this->postJson("/api/admin/cooperatives/{$cooperative->id}/approve", $this->checks())->assertOk();
    }

    public function test_cooperative_application_must_be_inside_the_municipality(): void
    {
        $this->postJson('/api/register', $this->registration(['role' => 'cooperative', 'ward' => 15]))
            ->assertJsonValidationErrors(['ward', 'cooperative_name', 'registration_number', 'address', 'pan_number']);
    }

    public function test_cooperative_must_mark_a_place_inside_godawari(): void
    {
        // Central Kathmandu.
        $this->postJson('/api/register', $this->application(['latitude' => 27.7172, 'longitude' => 85.3240]))
            ->assertJsonValidationErrors('latitude');
        $this->postJson('/api/register', $this->application(['map_url' => 'https://example.com/x']))
            ->assertJsonValidationErrors('map_url');
        $this->postJson('/api/register', $this->application(['documents' => []]))
            ->assertJsonValidationErrors(['documents.registration_certificate', 'documents.office_photo']);
        $this->postJson('/api/register', $this->application(['map_url' => 'https://maps.app.goo.gl/abc123']))->assertCreated();
        $this->assertDatabaseHas('cooperatives', ['name' => 'New Coop', 'latitude' => 27.5977]);
    }

    public function test_admin_can_reject_an_application_with_a_reason(): void
    {
        $pending = $this->cooperative('Pending', approved: false);
        $admin = $this->user('admin');

        $this->actingAs($this->user('buyer'))->postJson("/api/admin/cooperatives/{$pending->id}/reject", ['reason' => 'x'])->assertForbidden();
        $this->actingAs($admin)->postJson("/api/admin/cooperatives/{$pending->id}/reject")->assertJsonValidationErrors('reason');
        $this->actingAs($admin)->postJson("/api/admin/cooperatives/{$pending->id}/reject", ['reason' => 'Number not found'])
            ->assertOk()->assertJsonPath('rejection_reason', 'Number not found');
        $this->getJson('/api/admin/stats')->assertJsonPath('pending_cooperatives', 0);
        $this->getJson('/api/cooperatives')->assertJsonCount(0);

        // A rejected application can still be approved later.
        $this->postJson("/api/admin/cooperatives/{$pending->id}/approve", $this->checks())->assertOk()->assertJsonPath('rejected_at', null);

        $this->postJson("/api/admin/cooperatives/{$pending->id}/reject", ['reason' => 'x'])->assertStatus(422);
    }

    public function test_shoppers_see_only_approved_shops_without_private_details(): void
    {
        $shop = $this->cooperative('Open');
        $shop->update(['pan_number' => '123456789', 'registration_number' => 'R-9']);
        $pending = $this->cooperative('Pending', approved: false);
        $farmer = $this->user('farmer', $shop);
        Product::create($this->listing(['farmer_id' => $farmer->id, 'listed_by_id' => $farmer->id]));

        $this->getJson('/api/cooperatives')->assertJsonCount(1)->assertJsonPath('0.products_count', 1)
            ->assertJsonMissingPath('0.pan_number')->assertJsonMissingPath('0.registration_number');
        $this->getJson("/api/cooperatives/{$shop->id}")->assertOk()->assertJsonMissingPath('pan_number');
        $this->getJson("/api/cooperatives/{$pending->id}")->assertNotFound();
    }

    public function test_shops_and_admin_can_post_vacancies(): void
    {
        $job = [
            'type' => 'job', 'title' => 'Delivery person', 'description' => 'Ward 3.',
            'deadline' => today()->addWeek()->toDateString(), 'contact_phone' => '9800000000',
        ];
        $staff = $this->user('cooperative', $this->cooperative());

        $this->actingAs($this->user('buyer'))->postJson('/api/my-vacancies', $job)->assertForbidden();
        $this->actingAs($this->user('cooperative', $this->cooperative('Pending', approved: false)))
            ->postJson('/api/my-vacancies', $job)->assertForbidden();
        $this->actingAs($staff)->postJson('/api/my-vacancies', ['deadline' => today()->subDay()->toDateString()] + $job)
            ->assertJsonValidationErrors('deadline');
        $id = $this->postJson('/api/my-vacancies', $job)->assertCreated()->json('id');

        $other = $this->user('cooperative', $this->cooperative('Other'));
        $this->actingAs($other)->deleteJson("/api/my-vacancies/{$id}")->assertForbidden();

        $this->actingAs($this->user('admin'))->postJson('/api/my-vacancies', ['type' => 'training'] + $job)
            ->assertCreated()->assertJsonPath('cooperative_id', null);
        $this->getJson('/api/vacancies')->assertJsonCount(2, 'data');
        $this->getJson('/api/vacancies?type=job')->assertJsonCount(1, 'data');

        // Closed vacancies leave the website by themselves.
        $this->travel(8)->days();
        $this->getJson('/api/vacancies')->assertJsonCount(0, 'data');
        $this->deleteJson("/api/my-vacancies/{$id}")->assertNoContent();
    }

    public function test_staff_records_stay_with_their_employer(): void
    {
        $member = ['name' => 'Hari', 'position' => 'delivery', 'phone' => '9800000000', 'address' => 'Godawari', 'is_active' => true];
        $shop = $this->user('cooperative', $this->cooperative());
        $other = $this->user('cooperative', $this->cooperative('Other'));
        $admin = $this->user('admin');

        $this->actingAs($this->user('buyer'))->getJson('/api/staff')->assertForbidden();
        $this->actingAs($shop)->postJson('/api/staff', ['phone' => '123', 'position' => 'king'] + $member)
            ->assertJsonValidationErrors(['phone', 'position']);
        $id = $this->postJson('/api/staff', $member)->assertCreated()->json('id');

        foreach ([$other, $admin] as $stranger) {
            $this->actingAs($stranger)->getJson('/api/staff')->assertJsonCount(0);
            $this->putJson("/api/staff/{$id}", $member)->assertNotFound();
            $this->deleteJson("/api/staff/{$id}")->assertNotFound();
        }

        $this->postJson('/api/staff', $member)->assertCreated()->assertJsonPath('cooperative_id', null);
        $this->actingAs($shop)->putJson("/api/staff/{$id}", ['is_active' => false] + $member)->assertOk()->assertJsonPath('is_active', false);
        $this->getJson('/api/staff')->assertJsonCount(1);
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

    public function test_a_basket_becomes_one_order_per_cooperative_and_is_fulfilled(): void
    {
        $products = collect(['Coop A', 'Coop B'])->map(function (string $name) {
            $farmer = $this->user('farmer', $this->cooperative($name));

            return Product::create($this->listing(['farmer_id' => $farmer->id, 'listed_by_id' => $farmer->id]));
        });
        $buyer = $this->user('buyer');
        $basket = [
            'customer_name' => 'Sita', 'phone' => '9800000009', 'ward' => 3, 'address' => 'Godawari',
            'items' => $products->map(fn ($p) => ['product_id' => $p->id, 'quantity' => 4, 'price' => 50])->all(),
        ];

        $this->actingAs($buyer)->postJson('/api/orders', array_replace_recursive($basket, ['items' => [['quantity' => 11]]]))
            ->assertJsonValidationErrors('items');
        $this->actingAs($buyer)->postJson('/api/orders', array_replace_recursive($basket, ['items' => [['price' => 1]]]))
            ->assertJsonValidationErrors('items');
        $this->actingAs($buyer)->postJson('/api/orders', $basket)->assertCreated()->assertJsonCount(2)->assertJsonPath('0.total', 200);
        $this->assertEquals(6, $products[0]->fresh()->quantity);

        $staff = $this->user('cooperative', $products[0]->farmer->cooperative);
        $id = $this->actingAs($staff)->getJson('/api/orders')->assertJsonCount(1, 'data')->json('data.0.id');
        $this->postJson("/api/orders/{$id}/status", ['status' => 'delivered'])->assertStatus(422);
        $this->postJson("/api/orders/{$id}/status", ['status' => 'rejected'])->assertOk();
        $this->assertEquals(10, $products[0]->fresh()->quantity);

        $other = $this->user('cooperative', $products[1]->farmer->cooperative);
        $this->actingAs($other)->postJson("/api/orders/{$id}/status", ['status' => 'accepted'])->assertForbidden();
        $this->actingAs($this->user('buyer'))->getJson('/api/orders')->assertJsonCount(0, 'data');
    }

    public function test_a_listing_can_have_a_photo(): void
    {
        Storage::fake('public');
        $farmer = $this->user('farmer', $this->cooperative());

        $url = $this->actingAs($farmer)
            ->post('/api/my-products', $this->listing(['image' => UploadedFile::fake()->create('a.jpg', 10, 'image/jpeg')]), ['Accept' => 'application/json'])
            ->assertCreated()->json('image_url');
        Storage::disk('public')->assertExists(str_replace('/storage/', '', $url));

        $this->post('/api/my-products', $this->listing(['image' => UploadedFile::fake()->create('a.pdf', 10)]), ['Accept' => 'application/json'])
            ->assertJsonValidationErrors('image');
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
