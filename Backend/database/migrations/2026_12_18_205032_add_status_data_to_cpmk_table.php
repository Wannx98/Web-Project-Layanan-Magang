
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('cpmk', function (Blueprint $table) {
            $table->enum('status_data', [
                'DRAFT',
                'TERVERIFIKASI',
            ])->default('DRAFT')->after('deskripsi');
        });
    }

    public function down(): void
    {
        Schema::table('cpmk', function (Blueprint $table) {
            $table->dropColumn('status_data');
        });
    }
};
