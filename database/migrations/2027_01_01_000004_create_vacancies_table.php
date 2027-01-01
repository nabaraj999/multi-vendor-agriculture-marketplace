<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('vacancies', function (Blueprint $table) {
            $table->id();
            // Empty when the administrator posts it.
            $table->foreignId('cooperative_id')->nullable()->constrained()->cascadeOnDelete();
            $table->foreignId('posted_by')->constrained('users')->cascadeOnDelete();
            $table->string('type', 20);
            $table->string('title', 120);
            $table->text('description');
            $table->string('location', 150)->nullable();
            $table->unsignedSmallInteger('openings')->nullable();
            $table->date('deadline');
            $table->string('contact_phone', 20);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('vacancies');
    }
};
