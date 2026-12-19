<?php

namespace App\Services;

use App\Models\Mahasiswa;
use App\Models\ProgramMagang;
use App\Models\MataKuliah;
use App\Models\RekomendasiAi;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class RekomendasiAiService
{
    public function __construct(
        protected OllamaService $ollama
    ) {}

    public function buatRekomendasi(
        int $idMahasiswa,
        int $idProgram
    ): RekomendasiAi {

        // 1. Ambil data mahasiswa
        $mahasiswa = Mahasiswa::find($idMahasiswa);

        if (!$mahasiswa) {
            throw ValidationException::withMessages([
                'mahasiswa' => 'Data mahasiswa tidak ditemukan.',
            ]);
        }

        // 2. Ambil data program magang
        $program = ProgramMagang::find($idProgram);

        if (!$program) {
            throw ValidationException::withMessages([
                'program' => 'Program magang tidak ditemukan.',
            ]);
        }

        // 3. Ambil mata kuliah dan CPMK terverifikasi sesuai prodi
        $mataKuliah = MataKuliah::with([
            'cpmks' => function ($query) {
                $query->where('status_data', 'TERVERIFIKASI');
            }
        ])
            ->where('prodi', $mahasiswa->prodi)
            ->where('status_data', 'TERVERIFIKASI')
            ->whereHas('cpmks', function ($query) {
                $query->where('status_data', 'TERVERIFIKASI');
            })
            ->get();

        if ($mataKuliah->isEmpty()) {
            throw ValidationException::withMessages([
                'kurikulum' => 'Belum ada mata kuliah dengan CPMK terverifikasi untuk program studi mahasiswa.',
            ]);
        }

        // 4. Siapkan data kurikulum untuk AI
        $dataKurikulum = $mataKuliah->map(function ($mk) {
            return [
                'id_mk' => $mk->id_mk,
                'kode_mk' => $mk->kode_mk,
                'nama_mk' => $mk->nama_mk,
                'sks' => $mk->sks,
                'cpmk' => $mk->cpmks->map(function ($cpmk) {
                    return [
                        'id_cpmk' => $cpmk->id_cpmk,
                        'kode_cpmk' => $cpmk->kode_cpmk,
                        'deskripsi' => $cpmk->deskripsi,
                    ];
                })->values(),
            ];
        })->values();

        // 5. Siapkan data program magang
        $dataProgram = [
            'nama_program' => $program->nama_program,
            'deskripsi_pekerjaan' => $program->deskripsi_pekerjaan,
            'persyaratan' => $program->persyaratan,
        ];

        // 6. Buat instruksi untuk AI
        $prompt = "
Kamu adalah sistem rekomendasi akademik untuk program magang.

Tugasmu adalah menganalisis hubungan antara kompetensi
yang diperoleh mahasiswa dari mata kuliah dan CPMK
dengan kebutuhan pekerjaan magang.

DATA PROGRAM MAGANG:
" . json_encode(
    $dataProgram,
    JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT
) . "

DATA MATA KULIAH DAN CPMK:
" . json_encode(
    $dataKurikulum,
    JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT
) . "

ATURAN WAJIB:
1. Pilih maksimal 5 mata kuliah yang paling relevan.
2. Jangan memaksakan rekomendasi jika tidak relevan.
3. Setiap mata kuliah wajib memiliki satu CPMK yang tersedia
   pada data dan sudah terverifikasi.
4. id_cpmk tidak boleh null.
5. Skor relevansi harus berupa angka antara 60 sampai 100.
6. Jangan merekomendasikan mata kuliah yang sama lebih dari sekali.
7. Gunakan hanya ID mata kuliah dan CPMK dari data yang diberikan.
8. Jangan membuat, mengubah, atau mengarang ID.
9. Urutkan rekomendasi berdasarkan skor tertinggi ke terendah.
10. Berikan alasan yang spesifik dan berdasarkan deskripsi CPMK.
11. Jelaskan hubungan kompetensi CPMK dengan tugas pekerjaan magang.
12. Jangan merekomendasikan mata kuliah hanya karena namanya
    terdengar mirip dengan pekerjaan magang.
13. Jika hanya ada sedikit mata kuliah yang relevan,
    kembalikan hanya mata kuliah tersebut.
14. Jika tidak ada mata kuliah yang memenuhi skor minimum,
    kembalikan array rekomendasi kosong.

PANDUAN PENILAIAN:
- 90-100: Kompetensi CPMK sangat berkaitan langsung
  dengan pekerjaan magang.
- 80-89: Kompetensi CPMK sangat mendukung pekerjaan magang.
- 70-79: Kompetensi CPMK cukup mendukung pekerjaan magang.
- 60-69: Kompetensi CPMK memiliki keterkaitan pendukung.
- Di bawah 60: Jangan direkomendasikan.

FORMAT OUTPUT JSON:
{
    \"ringkasan\": \"Penjelasan singkat hasil analisis\",
    \"rekomendasi\": [
        {
            \"id_mk\": 11,
            \"id_cpmk\": 203,
            \"alasan\": \"Penjelasan hubungan kompetensi CPMK dengan pekerjaan magang\",
            \"skor_relevansi\": 90
        }
    ]
}

Kembalikan JSON saja tanpa markdown.
";

        // 7. Kirim permintaan ke Ollama
        $hasilAi = $this->ollama->generate($prompt);

        $hasil = json_decode($hasilAi, true);

        if (
            !is_array($hasil) ||
            !isset($hasil['ringkasan']) ||
            !is_string($hasil['ringkasan']) ||
            trim($hasil['ringkasan']) === '' ||
            !isset($hasil['rekomendasi']) ||
            !is_array($hasil['rekomendasi'])
        ) {
            throw ValidationException::withMessages([
                'ai' => 'Format hasil rekomendasi dari AI tidak valid.',
            ]);
        }

        // 8. Validasi ID dan hasil rekomendasi AI
        $daftarMk = $mataKuliah->keyBy('id_mk');

        $detailTervalidasi = [];
        $mkTerpilih = [];

        if (count($hasil['rekomendasi']) > 5) {
            throw ValidationException::withMessages([
                'ai' => 'AI menghasilkan lebih dari 5 rekomendasi mata kuliah.',
            ]);
        }

        foreach ($hasil['rekomendasi'] as $item) {

            if (!is_array($item)) {
                throw ValidationException::withMessages([
                    'ai' => 'Format detail rekomendasi dari AI tidak valid.',
                ]);
            }

            $idMk = filter_var(
                $item['id_mk'] ?? null,
                FILTER_VALIDATE_INT
            );

            $idCpmk = filter_var(
                $item['id_cpmk'] ?? null,
                FILTER_VALIDATE_INT
            );

            $skor = $item['skor_relevansi'] ?? null;
            $alasan = $item['alasan'] ?? null;

            if (
                !$idMk ||
                !$daftarMk->has($idMk) ||
                isset($mkTerpilih[$idMk]) ||
                !$idCpmk ||
                !is_numeric($skor) ||
                $skor < 60 ||
                $skor > 100 ||
                !is_string($alasan) ||
                trim($alasan) === ''
            ) {
                throw ValidationException::withMessages([
                    'ai' => 'AI menghasilkan rekomendasi dengan data yang tidak valid.',
                ]);
            }

            $mk = $daftarMk->get($idMk);

            // Pastikan CPMK benar-benar terverifikasi
            // dan berasal dari mata kuliah yang dipilih
            $cpmkValid = $mk->cpmks->contains(
                'id_cpmk',
                $idCpmk
            );

            if (!$cpmkValid) {
                throw ValidationException::withMessages([
                    'ai' => 'AI memilih CPMK yang tidak terverifikasi atau tidak sesuai dengan mata kuliah.',
                ]);
            }

            $mkTerpilih[$idMk] = true;

            $detailTervalidasi[] = [
                'id_mk' => $idMk,
                'id_cpmk' => $idCpmk,
                'alasan' => trim($alasan),
                'skor_relevansi' => $skor,
            ];
        }

        // 9. Urutkan hasil berdasarkan skor tertinggi
        usort(
            $detailTervalidasi,
            fn ($a, $b) =>
                $b['skor_relevansi'] <=> $a['skor_relevansi']
        );

        // 10. Simpan rekomendasi dan detail ke database
        return DB::transaction(function () use (
            $idMahasiswa,
            $idProgram,
            $hasil,
            $detailTervalidasi
        ) {

            $rekomendasi = RekomendasiAi::create([
                'id_mahasiswa' => $idMahasiswa,
                'id_program' => $idProgram,
                'tanggal_dibuat' => now()->toDateString(),
                'versi_model' => config('ai.ollama.model'),
                'ringkasan' => $hasil['ringkasan'],
            ]);

            foreach ($detailTervalidasi as $detail) {
                $rekomendasi->details()->create($detail);
            }

            return $rekomendasi->load([
                'mahasiswa',
                'programMagang',
                'details.mataKuliah',
                'details.cpmk',
            ]);
        });
    }
}
