<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', fn (Blueprint $table) => $table->timestamp('suspended_at')->nullable());
        // Separate from is_active so the owner cannot undo an administrator's decision.
        Schema::table('products', fn (Blueprint $table) => $table->timestamp('blocked_at')->nullable());
    }

    public function down(): void
    {
        Schema::table('users', fn (Blueprint $table) => $table->dropColumn('suspended_at'));
        Schema::table('products', fn (Blueprint $table) => $table->dropColumn('blocked_at'));
    }
};
