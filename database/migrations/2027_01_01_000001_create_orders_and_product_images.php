<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('products', fn (Blueprint $table) => $table->string('image_path')->nullable());

        // One order per cooperative: a basket from two cooperatives becomes two orders.
        Schema::create('orders', function (Blueprint $table) {
            $table->id();
            $table->foreignId('buyer_id')->constrained('users');
            $table->foreignId('cooperative_id')->constrained();
            $table->string('customer_name', 100);
            $table->string('phone', 20);
            $table->unsignedTinyInteger('ward');
            $table->string('address', 150);
            $table->string('note', 300)->nullable();
            $table->decimal('total', 12, 2);
            $table->string('status', 20)->default('pending');
            $table->timestamps();
        });

        Schema::create('order_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained()->cascadeOnDelete();
            $table->foreignId('product_id')->nullable()->constrained()->nullOnDelete();
            // Copied so an old order does not change when the listing is edited or deleted.
            $table->string('name');
            $table->string('unit', 10);
            $table->decimal('price', 10, 2);
            $table->decimal('quantity', 10, 2);
        });

        Schema::create('order_events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained()->cascadeOnDelete();
            $table->string('status', 20);
            $table->timestamp('created_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('order_events');
        Schema::dropIfExists('order_items');
        Schema::dropIfExists('orders');
        Schema::table('products', fn (Blueprint $table) => $table->dropColumn('image_path'));
    }
};
