<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\MataKuliah;

class MataKuliahSeeder extends Seeder
{
    public function run(): void
    {
        $prodi = 'Teknik Informatika';

        $data = [
            // SEMESTER I
            ['UIN6033201', 'Studi Islam', 4, 1],
            ['UIN6032205', 'Praktikum Qira’ah dan Ibadah', 2, 1],
            ['FST6091201', 'Literasi Digital', 2, 1],
            ['FST6094102', 'Matematika Diskrit', 4, 1],
            ['FST6091101', 'Dasar-dasar Pemrograman', 3, 1],
            ['FST6091125', 'Elektronika Dasar', 3, 1],
            ['NAS6112203', 'Pendidikan Kewarganegaraan', 2, 1],

            // SEMESTER II
            ['NAS6112202', 'Pendidikan Pancasila', 2, 2],
            ['UIN6032202', 'Islam dan Ilmu Pengetahuan', 3, 2],
            ['FST6091120', 'Statistika Informatika', 3, 2],
            ['FST6091102', 'Pemrograman Lanjut', 3, 2],
            ['FST6091122', 'Matematika Informatika I', 3, 2],
            ['FST6091202', 'Aljabar Linier', 3, 2],
            ['FST6091104', 'Sistem Digital', 3, 2],

            // SEMESTER III
            ['UIN6014203', 'Bahasa Inggris', 3, 3],
            ['FST6091103', 'Sistem Basis Data', 3, 3],
            ['FST6091105', 'Organisasi dan Arsitektur Komputer', 4, 3],
            ['FST6091106', 'Jaringan Komputer', 4, 3],
            ['FST6091107', 'Struktur Data dan Algoritma', 3, 3],
            ['FST6091123', 'Matematika Informatika II', 3, 3],
            ['FST6091108', 'Rekayasa Perangkat Lunak', 3, 3],

            // SEMESTER IV
            ['UIN6021204', 'Bahasa Arab', 3, 4],
            ['FST6091109', 'Desain dan Analisis Algoritma', 4, 4],
            ['FST6091110', 'Sistem Operasi', 3, 4],
            ['FST6091111', 'Teori Bahasa dan Automata', 4, 4],
            ['FST6091112', 'Analisis dan Desain Sistem', 3, 4],
            ['FST6093111', 'Interaksi Manusia dan Komputer', 3, 4],
            ['FST6091126', 'Metode Numerik', 3, 4],

            // SEMESTER V
            ['UIN6000208', 'Metodologi Penelitian', 3, 5],
            ['FST6091261', 'Etika Profesi Teknologi Informasi', 2, 5],
            ['FST6091114', 'Pemrograman Berbasis Platform', 3, 5],
            ['FST6091115', 'Keamanan Siber', 3, 5],
            ['FST6091116', 'Kecerdasan Artifisial', 3, 5],
            ['FST6091117', 'Pemodelan dan Simulasi', 3, 5],

            // SEMESTER VI
            ['NAS6013203', 'Bahasa Indonesia', 3, 6],
            ['FST6092035', 'Technopreneurship', 2, 6],
            ['FST6091118', 'Kapita Selekta', 3, 6],
            ['FST6091119', 'Manajemen Proyek Teknologi Informasi', 3, 6],

            // SEMESTER VII
            ['UIN6000206', 'Kuliah Kerja Nyata', 4, 7],
            ['UIN6000207', 'Kuliah Kerja Lapangan', 4, 7],

            // SEMESTER VIII
            ['UIN6000312', 'Tugas Akhir', 6, 8],
            ['FST6091127', 'Seminar', 1, 8],

            // MATA KULIAH PILIHAN
            ['FST6091301', 'Penjaminan Mutu Perangkat Lunak', 3, null],
            ['FST6091303', 'Rekayasa Prasyarat', 3, null],
            ['FST6091305', 'Rekayasa Perangkat Lunak Lanjut', 3, null],
            ['FST6091308', 'Arsitektur Enterprise', 3, null],
            ['FST6091310', 'Topik Khusus', 3, null],
            ['FST6091316', 'Kecerdasan Komputasional', 3, null],
            ['FST6091318', 'Jaringan Sensor Nirkabel', 3, null],
            ['FST6091319', 'Sistem Benam', 3, null],
            ['FST6091321', 'Sistem Operasi Lanjut', 3, null],
            ['FST6091322', 'Sistem Basis Data Lanjut', 3, null],
            ['FST6097226', 'Robotika', 3, null],
            ['FST6091302', 'Proyek Perangkat Lunak', 3, null],
            ['FST6091304', 'Proses Perangkat Lunak', 3, null],
            ['FST6091306', 'Komputasi Awan', 3, null],
            ['FST6091307', 'Infrastruktur Teknologi Informasi', 3, null],
            ['FST6091309', 'Manajemen Layanan Teknologi Informasi', 3, null],
            ['FST6091311', 'Studi Kasus', 3, null],
            ['FST6091312', 'Kriptografi', 3, null],
            ['FST6091313', 'Pemrosesan Bahasa Alami', 3, null],
            ['FST6091314', 'Sains Data', 3, null],
            ['FST6091315', 'Visi Komputer', 3, null],
            ['FST6091317', 'Forensik Digital', 3, null],
            ['FST6091320', 'Internet untuk Segala', 3, null],
            ['FST6091323', 'Penambangan Proses dan Intelijen Proses', 3, null],
        ];

        foreach ($data as [$kode, $nama, $sks, $semester]) {
            MataKuliah::updateOrCreate(
                [
                    'kode_mk' => $kode,
                    'prodi' => $prodi,
                ],
                [
                    'nama_mk' => $nama,
                    'sks' => $sks,
                    'semester' => $semester,
                    'status_data' => 'TERVERIFIKASI',
                ]
            );
        }
    }
}
