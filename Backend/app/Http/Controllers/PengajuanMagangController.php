<?php

namespace App\Http\Controllers;

use App\Models\DokumenPengajuan;
use App\Models\PengajuanMagang;
use App\Models\ProgramMagang;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class PengajuanMagangController extends Controller
{
    // Mahasiswa mengajukan program magang beserta dokumen
    public function store(Request $request)
    {
        $validated = $request->validate([
            'id_program' => 'required|exists:program_magang,id_program',
            'catatan_mahasiswa' => 'nullable|string|max:1000',

            'dokumen' => 'nullable|array',
            'dokumen.*.id_dokumen_persyaratan' => 'required|integer|distinct',
            'dokumen.*.file' => 'required|file|mimes:pdf|max:5120',
        ], [
            'dokumen.*.id_dokumen_persyaratan.required' =>
                'Setiap dokumen harus memiliki ID persyaratan.',
            'dokumen.*.id_dokumen_persyaratan.distinct' =>
                'Satu persyaratan hanya boleh diunggah satu kali.',
            'dokumen.*.file.required' =>
                'File dokumen wajib diunggah.',
            'dokumen.*.file.mimes' =>
                'Dokumen harus menggunakan format PDF.',
            'dokumen.*.file.max' =>
                'Ukuran setiap dokumen maksimal 5 MB.',
        ]);

        $mahasiswa = $request->user()->mahasiswa;

        if (!$mahasiswa) {
            return response()->json([
                'success' => false,
                'message' => 'Profil mahasiswa tidak ditemukan.',
            ], 404);
        }

        // Ambil program beserta persyaratan dokumennya
        $program = ProgramMagang::with('dokumenPersyaratans')
            ->where('id_program', $validated['id_program'])
            ->where('status_pengajuan', 'DISETUJUI')
            ->where('status_program', 'AKTIF')
            ->first();

        if (!$program) {
            return response()->json([
                'success' => false,
                'message' => 'Program magang tidak tersedia.',
            ], 404);
        }

        // Program harus memiliki konfigurasi dokumen
        if ($program->dokumenPersyaratans->isEmpty()) {
            return response()->json([
                'success' => false,
                'message' => 'Program ini belum memiliki dokumen persyaratan. Silakan hubungi admin atau pemilik program.',
            ], 422);
        }

        // Periksa apakah mahasiswa sudah pernah mengajukan
        $sudahMengajukan = PengajuanMagang::where(
            'id_mahasiswa',
            $mahasiswa->id_mahasiswa
        )
            ->where('id_program', $program->id_program)
            ->exists();

        if ($sudahMengajukan) {
            return response()->json([
                'success' => false,
                'message' => 'Kamu sudah mengajukan program magang ini.',
            ], 422);
        }

        $dokumenInput = $request->input('dokumen', []);
        $dokumenFiles = $request->file('dokumen', []);

        // Ambil seluruh ID persyaratan yang dimiliki program
        $persyaratanProgram = $program->dokumenPersyaratans
            ->keyBy('id_dokumen_persyaratan');

        // Ambil ID persyaratan yang dikirim mahasiswa
        $uploadedIds = [];

        foreach ($dokumenInput as $index => $item) {
            $idPersyaratan = (int) $item['id_dokumen_persyaratan'];

            // Pastikan persyaratan memang milik program yang dipilih
            if (!$persyaratanProgram->has($idPersyaratan)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Terdapat dokumen yang bukan persyaratan program ini.',
                ], 422);
            }

            // Pastikan file benar-benar tersedia
            if (!isset($dokumenFiles[$index]['file'])) {
                return response()->json([
                    'success' => false,
                    'message' => 'File untuk salah satu persyaratan belum diunggah.',
                ], 422);
            }

            $uploadedIds[] = $idPersyaratan;
        }

        // Ambil semua persyaratan yang wajib
        $requiredIds = $program->dokumenPersyaratans
            ->where('wajib', true)
            ->pluck('id_dokumen_persyaratan')
            ->map(fn ($id) => (int) $id)
            ->all();

        // Cari persyaratan wajib yang belum diunggah
        $missingIds = array_diff($requiredIds, $uploadedIds);

        if (!empty($missingIds)) {
            $missingNames = $program->dokumenPersyaratans
                ->whereIn('id_dokumen_persyaratan', $missingIds)
                ->pluck('nama_dokumen')
                ->values();

            return response()->json([
                'success' => false,
                'message' => 'Pengajuan tidak dapat dikirim karena masih ada dokumen wajib yang belum diunggah.',
                'dokumen_belum_lengkap' => $missingNames,
            ], 422);
        }

        $fileTersimpan = [];

        try {
            $pengajuan = DB::transaction(function () use (
                $request,
                $mahasiswa,
                $program,
                $dokumenInput,
                $dokumenFiles,
                &$fileTersimpan
            ) {
                $pengajuan = PengajuanMagang::create([
                    'id_mahasiswa' => $mahasiswa->id_mahasiswa,
                    'id_program' => $program->id_program,
                    'id_dosen' => $mahasiswa->id_dosen_pembimbing,
                    'status' => 'MENUNGGU_SCREENING',
                    'catatan_mahasiswa' => $request->catatan_mahasiswa,
                ]);

                foreach ($dokumenInput as $index => $item) {
                    $file = $dokumenFiles[$index]['file'];

                    $idPersyaratan = (int) $item['id_dokumen_persyaratan'];

                    $persyaratan = $program->dokumenPersyaratans
                        ->firstWhere('id_dokumen_persyaratan', $idPersyaratan);

                    $path = $file->store(
                        'dokumen-pengajuan/' . $pengajuan->id_pengajuan,
                        'public'
                    );

                    $fileTersimpan[] = $path;

                    DokumenPengajuan::create([
                        'id_pengajuan' => $pengajuan->id_pengajuan,
                        'id_dokumen_persyaratan' => $idPersyaratan,
                        'nama_dokumen' => $file->getClientOriginalName(),
                        'jenis_dokumen' => $persyaratan->nama_dokumen,
                        'url_file' => $path,
                        'tanggal_upload' => now()->toDateString(),
                        'status_verifikasi' => 'MENUNGGU',
                    ]);
                }

                return $pengajuan->load('dokumenPengajuans');
            });

            return response()->json([
                'success' => true,
                'message' => 'Pengajuan magang dan dokumen berhasil dikirim.',
                'data' => $pengajuan,
            ], 201);

        } catch (\Throwable $e) {
            foreach ($fileTersimpan as $path) {
                Storage::disk('public')->delete($path);
            }

            throw $e;
        }
    }

    // Mahasiswa memperbaiki dan mengirim ulang pengajuan yang sama
    public function resubmit(Request $request, $id)
    {
        $validated = $request->validate([
            'catatan_mahasiswa' => 'nullable|string|max:1000',
            'dokumen' => 'nullable|array',
            'dokumen.*.id_dokumen_persyaratan' => 'required|integer|distinct',
            'dokumen.*.file' => 'required|file|mimes:pdf|max:5120',
        ], [
            'dokumen.*.id_dokumen_persyaratan.required' =>
                'Setiap dokumen harus memiliki ID persyaratan.',
            'dokumen.*.id_dokumen_persyaratan.distinct' =>
                'Satu persyaratan hanya boleh diunggah satu kali.',
            'dokumen.*.file.required' =>
                'File dokumen wajib diunggah.',
            'dokumen.*.file.mimes' =>
                'Dokumen harus menggunakan format PDF.',
            'dokumen.*.file.max' =>
                'Ukuran setiap dokumen maksimal 5 MB.',
        ]);

        $mahasiswa = $request->user()->mahasiswa;

        if (!$mahasiswa) {
            return response()->json([
                'success' => false,
                'message' => 'Profil mahasiswa tidak ditemukan.',
            ], 404);
        }

        // Pastikan pengajuan milik mahasiswa yang sedang login
        $pengajuan = PengajuanMagang::with([
            'program.dokumenPersyaratans',
            'dokumenPengajuans',
        ])
            ->where('id_pengajuan', $id)
            ->where('id_mahasiswa', $mahasiswa->id_mahasiswa)
            ->first();

        if (!$pengajuan) {
            return response()->json([
                'success' => false,
                'message' => 'Pengajuan magang tidak ditemukan.',
            ], 404);
        }

        // Resubmit hanya diperbolehkan jika dosen meminta perbaikan
        if ($pengajuan->status !== 'PERLU_PERBAIKAN_DOSEN') {
            return response()->json([
                'success' => false,
                'message' => 'Pengajuan ini tidak sedang menunggu perbaikan.',
            ], 422);
        }

        $program = $pengajuan->program;

        if (!$program) {
            return response()->json([
                'success' => false,
                'message' => 'Program magang tidak ditemukan.',
            ], 404);
        }

        $dokumenInput = $request->input('dokumen', []);
        $dokumenFiles = $request->file('dokumen', []);

        $persyaratanProgram = $program->dokumenPersyaratans
            ->keyBy('id_dokumen_persyaratan');

        $uploadedIds = [];

        foreach ($dokumenInput as $index => $item) {
            $idPersyaratan = (int) $item['id_dokumen_persyaratan'];

            if (!$persyaratanProgram->has($idPersyaratan)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Dokumen bukan persyaratan program ini.',
                ], 422);
            }

            if (!isset($dokumenFiles[$index]['file'])) {
                return response()->json([
                    'success' => false,
                    'message' => 'File salah satu dokumen belum diunggah.',
                ], 422);
            }

            $uploadedIds[] = $idPersyaratan;
        }

        // Gabungkan dokumen lama dengan dokumen yang akan diganti
        $dokumenLamaIds = $pengajuan->dokumenPengajuans
            ->pluck('id_dokumen_persyaratan')
            ->map(fn ($id) => (int) $id)
            ->all();

        $dokumenAkhirIds = array_unique(array_merge(
            $dokumenLamaIds,
            $uploadedIds
        ));

        $requiredIds = $program->dokumenPersyaratans
            ->where('wajib', true)
            ->pluck('id_dokumen_persyaratan')
            ->map(fn ($id) => (int) $id)
            ->all();

        $missingIds = array_diff($requiredIds, $dokumenAkhirIds);

        if (!empty($missingIds)) {
            $missingNames = $program->dokumenPersyaratans
                ->whereIn('id_dokumen_persyaratan', $missingIds)
                ->pluck('nama_dokumen')
                ->values();

            return response()->json([
                'success' => false,
                'message' => 'Masih ada dokumen wajib yang belum tersedia.',
                'dokumen_belum_lengkap' => $missingNames,
            ], 422);
        }

        $fileTersimpan = [];
        $fileLama = [];

        try {
            $hasil = DB::transaction(function () use (
                $request,
                $pengajuan,
                $program,
                $dokumenInput,
                $dokumenFiles,
                &$fileTersimpan,
                &$fileLama
            ) {
                foreach ($dokumenInput as $index => $item) {
                    $idPersyaratan = (int) $item['id_dokumen_persyaratan'];
                    $file = $dokumenFiles[$index]['file'];

                    $persyaratan = $program->dokumenPersyaratans
                        ->firstWhere('id_dokumen_persyaratan', $idPersyaratan);

                    // Hapus catatan dokumen lama untuk persyaratan yang diganti
                    $dokumenLama = DokumenPengajuan::where(
                        'id_pengajuan',
                        $pengajuan->id_pengajuan
                    )
                        ->where('id_dokumen_persyaratan', $idPersyaratan)
                        ->get();

                    foreach ($dokumenLama as $dokumen) {
                        $fileLama[] = $dokumen->url_file;
                        $dokumen->delete();
                    }

                    // Simpan file baru
                    $path = $file->store(
                        'dokumen-pengajuan/' . $pengajuan->id_pengajuan,
                        'public'
                    );

                    $fileTersimpan[] = $path;

                    DokumenPengajuan::create([
                        'id_pengajuan' => $pengajuan->id_pengajuan,
                        'id_dokumen_persyaratan' => $idPersyaratan,
                        'nama_dokumen' => $file->getClientOriginalName(),
                        'jenis_dokumen' => $persyaratan->nama_dokumen,
                        'url_file' => $path,
                        'tanggal_upload' => now()->toDateString(),
                        'status_verifikasi' => 'MENUNGGU',
                    ]);
                }

                // Kembalikan status pengajuan ke tahap screening
                $pengajuan->update([
                    'status' => 'MENUNGGU_SCREENING',
                    'catatan_mahasiswa' => $validatedCatatan =
                        $request->input('catatan_mahasiswa'),
                ]);

                return $pengajuan->fresh([
                    'program.instansi',
                    'dosen',
                    'dokumenPengajuans.dokumenPersyaratan',
                    'screenings',
                ]);
            });

            // Hapus file lama setelah transaksi database berhasil
            foreach ($fileLama as $path) {
                if ($path) {
                    Storage::disk('public')->delete($path);
                }
            }

            return response()->json([
                'success' => true,
                'message' => 'Pengajuan berhasil diperbaiki dan dikirim ulang.',
                'data' => $hasil,
            ]);

        } catch (\Throwable $e) {
            // Bersihkan file baru jika transaksi gagal
            foreach ($fileTersimpan as $path) {
                Storage::disk('public')->delete($path);
            }

            throw $e;
        }
    }


    // Mahasiswa melihat daftar pengajuan miliknya
    public function index(Request $request)
    {
        $mahasiswa = $request->user()->mahasiswa;

        if (!$mahasiswa) {
            return response()->json([
                'success' => false,
                'message' => 'Profil mahasiswa tidak ditemukan.',
            ], 404);
        }

        $pengajuan = PengajuanMagang::with([
            'program.instansi:id_instansi,nama_instansi',
            'program.dokumenPersyaratans',
            'dosen:id_dosen,nama',
            'dokumenPengajuans.dokumenPersyaratan',
            'screenings',
            'pengajuanKonversi',
        ])
            ->where('id_mahasiswa', $mahasiswa->id_mahasiswa)
            ->orderByDesc('tanggal_pengajuan')
            ->get();

        return response()->json([
            'success' => true,
            'total' => $pengajuan->count(),
            'data' => $pengajuan,
        ]);
    }
}
