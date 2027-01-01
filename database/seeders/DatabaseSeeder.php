<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Cooperative;
use App\Models\Product;
use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /** Demo data for local development. All demo accounts use the password "password". */
    public function run(): void
    {
        if (! app()->environment('local', 'testing')) {
            $this->command->warn('Demo seeder skipped outside local and testing environments.');

            return;
        }

        $categories = collect(['Vegetables', 'Fruits', 'Grains', 'Dairy', 'Spices'])
            ->mapWithKeys(fn ($name) => [$name => Category::firstOrCreate(['name' => $name])->id]);

        $cooperative = Cooperative::firstOrCreate(
            ['name' => 'Godawari Fresh Shop'],
            [
                'district' => 'Lalitpur', 'phone' => '9800000000', 'approved_at' => now(),
                'registration_number' => 'DEMO-001', 'ward' => 3, 'address' => 'Godawari',
            ],
        );

        $user = fn (string $role, string $name, ?int $cooperativeId = null) => User::firstOrCreate(
            ['email' => "$role@example.com"],
            [
                'name' => $name, 'role' => $role, 'phone' => '9800000001', 'password' => 'password',
                'cooperative_id' => $cooperativeId, 'verified_at' => now(),
            ],
        );

        $user('admin', 'Administrator');
        $user('buyer', 'Demo Buyer');
        $staff = $user('cooperative', 'Demo Staff', $cooperative->id);
        $farmer = $user('farmer', 'Demo Farmer', $cooperative->id);

        foreach ([
            ['Tomato', 'Vegetables', 'kg', 150, 60],
            ['Cauliflower', 'Vegetables', 'kg', 90, 45],
            ['Orange', 'Fruits', 'kg', 200, 110],
            ['Rice', 'Grains', 'quintal', 12, 7500],
        ] as [$name, $category, $unit, $quantity, $price]) {
            Product::firstOrCreate(
                ['farmer_id' => $farmer->id, 'name' => $name],
                [
                    'listed_by_id' => $staff->id, 'category_id' => $categories[$category],
                    'unit' => $unit, 'quantity' => $quantity, 'price' => $price, 'harvest_date' => now(),
                ],
            );
        }
    }
}
