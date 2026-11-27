<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('pontos', function (Blueprint $table) {
            $table->unsignedBigInteger('nsr')->nullable()->unique()->after('id');
            $table->string('hash_comprovante', 64)->nullable()->after('status');
        });
    }

    public function down(): void
    {
        Schema::table('pontos', function (Blueprint $table) {
            $table->dropUnique(['nsr']);
            $table->dropColumn(['nsr', 'hash_comprovante']);
        });
    }
};
