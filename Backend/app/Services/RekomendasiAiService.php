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

        // 3. Ambil mata kuliah dan CPMK sesuai prodi
        $mataKuliah = MataKuliah::with('cpmks')
            ->where('prodi', $mahasiswa->prodi)
            ->get();

        if ($mataKuliah->isEmpty()) {
            throw ValidationException::withMessages([
                'mata_kuliah' => 'Belum ada data mata kuliah untuk program studi mahasiswa.',
            ]);
        }

        // 4. Siapkan data untuk AI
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

        $dataProgram = [
            'nama_program' => $program->nama_program,
            'deskripsi_pekerjaan' => $program->deskripsi_pekerjaan,
            'persyaratan' => $program->persyaratan,
        ];

        // 5. Buat instruksi untuk AI
        $prompt = "
Kamu adalah sistem rekomendasi akademik untuk program magang.

Analisis kesesuaian program magang dengan mata kuliah dan CPMK mahasiswa.

DATA PROGRAM MAGANG:
" . json_encode($dataProgram, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT) . "

DATA MATA KULIAH DAN CPMK:
" . json_encode($dataKurikulum, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT) . "

ATURAN:
1. Pilih hanya mata kuliah dan CPMK dari data yang diberikan.
2. Jangan membuat ID baru.
3. Pilih mata kuliah yang relevan dengan pekerjaan magang.
4. Berikan alasan relevansi yang jelas.
5. Berikan skor relevansi angka 0 sampai 100.
6. Jika tidak ada CPMK yang cocok, gunakan null untuk id_cpmk.
7. Jangan merekomendasikan mata kuliah yang sama lebih dari sekali.

Kembalikan JSON dengan format:
{
    \"ringkasan\": \"Penjelasan singkat hasil analisis\",
    \"rekomendasi\": [
        {
            \"id_mk\": 1,
            \"id_cpmk\": 1,
            \"alasan\": \"Alasan mata kuliah relevan\",
            \"skor_relevansi\": 90
        }
    ]
}

Kembalikan JSON saja tanpa markdown.
";

        // 6. Kirim permintaan ke Ollama
        $hasilAi = $this->ollama->generate($prompt);

        $hasil = json_decode($hasilAi, true);

        if (
            !is_array($hasil) ||
            !isset($hasil['ringkasan']) ||
            !isset($hasil['rekomendasi']) ||
            !is_array($hasil['rekomendasi'])
        ) {
            throw ValidationException::withMessages([
                'ai' => 'Format hasil rekomendasi dari AI tidak valid.',
            ]);
        }

        // 7. Validasi ID yang diberikan AI
        $daftarMk = $mataKuliah->keyBy('id_mk');
        $detailTervalidasi = [];
        $mkTerpilih = [];

        foreach ($hasil['rekomendasi'] as $item) {

            $idMk = filter_var(
                $item['id_mk'] ?? null,
                FILTER_VALIDATE_INT
            );

            $idCpmk = $item['id_cpmk'] ?? null;
            $skor = $item['skor_relevansi'] ?? null;
            $alasan = $item['alasan'] ?? null;

            if (
                !$idMk ||
                !$daftarMk->has($idMk) ||
                isset($mkTerpilih[$idMk]) ||
                !is_numeric($skor) ||
                $skor < 0 ||
                $skor > 100 ||
                !is_string($alasan) ||
                trim($alasan) === ''
            ) {
                throw ValidationException::withMessages([
                    'ai' => 'AI menghasilkan rekomendasi dengan data yang tidak valid.',
                ]);
            }

            $mk = $daftarMk->get($idMk);

            if ($idCpmk !== null) {
                $idCpmk = filter_var(
                    $idCpmk,
                    FILTER_VALIDATE_INT
                );

                $cpmkValid = $idCpmk
                    && $mk->cpmks->contains('id_cpmk', $idCpmk);

                if (!$cpmkValid) {
                    throw ValidationException::withMessages([
                        'ai' => 'AI memilih CPMK yang tidak sesuai dengan mata kuliah.',
                    ]);
                }
            }

            $mkTerpilih[$idMk] = true;

            $detailTervalidasi[] = [
                'id_mk' => $idMk,
                'id_cpmk' => $idCpmk,
                'alasan' => trim($alasan),
                'skor_relevansi' => $skor,
            ];
        }

        // 8. Simpan rekomendasi dan detail ke database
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
