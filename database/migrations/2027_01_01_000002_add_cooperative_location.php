<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('cooperatives', function (Blueprint $table) {
            $table->decimal('latitude', 10, 7)->nullable();
            $table->decimal('longitude', 10, 7)->nullable();
            $table->string('map_url', 500)->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('cooperatives', fn (Blueprint $table) => $table->dropColumn(['latitude', 'longitude', 'map_url']));
    }
};
