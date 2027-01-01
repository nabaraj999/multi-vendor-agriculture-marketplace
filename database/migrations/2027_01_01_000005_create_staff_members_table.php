<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Employment records, not login accounts.
        Schema::create('staff_members', function (Blueprint $table) {
            $table->id();
            // Empty for the administrator's own staff.
            $table->foreignId('cooperative_id')->nullable()->constrained()->cascadeOnDelete();
            $table->string('name', 100);
            $table->string('position', 20);
            $table->string('phone', 20);
            $table->string('email', 150)->nullable();
            $table->string('address', 150);
            $table->string('citizenship_number', 30)->nullable();
            $table->date('joined_on')->nullable();
            $table->decimal('salary', 10, 2)->nullable();
            $table->string('emergency_phone', 20)->nullable();
            $table->string('note', 300)->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('staff_members');
    }
};
