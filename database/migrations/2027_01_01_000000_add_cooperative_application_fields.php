<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Nullable so cooperatives created before the application form still load.
        Schema::table('cooperatives', function (Blueprint $table) {
            $table->string('registration_number', 50)->nullable()->unique();
            $table->unsignedTinyInteger('ward')->nullable();
            $table->string('address', 150)->nullable();
            $table->unsignedInteger('farmer_count')->nullable();
            $table->timestamp('rejected_at')->nullable();
            $table->string('rejection_reason', 300)->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('cooperatives', fn (Blueprint $table) => $table->dropColumn(
            ['registration_number', 'ward', 'address', 'farmer_count', 'rejected_at', 'rejection_reason']
        ));
    }
};
