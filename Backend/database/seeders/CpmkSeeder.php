<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use App\Models\Cpmk;
use App\Models\MataKuliah;

class CpmkSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $mataKuliah = MataKuliah::all();

        foreach ($mataKuliah as $mk) {

            $daftarCpmk = [
                [
                    'kode_cpmk' => 'CPMK-01',
                    'deskripsi' => 'Mampu menjelaskan konsep dasar dan prinsip utama dalam mata kuliah ' . $mk->nama_mk . '.',
                ],
                [
                    'kode_cpmk' => 'CPMK-02',
                    'deskripsi' => 'Mampu menerapkan konsep dan metode yang dipelajari dalam mata kuliah ' . $mk->nama_mk . ' untuk menyelesaikan permasalahan.',
                ],
                [
                    'kode_cpmk' => 'CPMK-03',
                    'deskripsi' => 'Mampu menganalisis dan mengevaluasi hasil penerapan materi dalam mata kuliah ' . $mk->nama_mk . '.',
                ],
            ];

            foreach ($daftarCpmk as $cpmk) {
                Cpmk::updateOrCreate(
                    [
                        'id_mk' => $mk->id_mk,
                        'kode_cpmk' => $cpmk['kode_cpmk'],
                    ],
                    [
                        'deskripsi' => $cpmk['deskripsi'],
                        'status_data' => 'DRAFT',
                    ]
                );
            }
        }
    }
}
