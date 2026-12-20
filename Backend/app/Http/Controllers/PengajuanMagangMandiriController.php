<?php

namespace App\Http\Controllers;

use App\Models\PengajuanMagangMandiri;
use App\Models\DokumenPengajuanMandiri;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class PengajuanMagangMandiriController extends Controller
{
    // Mahasiswa mengajukan magang mandiri
    public function store(Request $request)
    {
        $validated = $request->validate([
            'nama_instansi' => 'required|string|max:255',
            'alamat_instansi' => 'required|string|max:1000',
            'website_instansi' => 'nullable|url|max:255',
            'email_instansi' => 'nullable|email|max:255',

            'nama_posisi' => 'required|string|max:255',
            'deskripsi_pekerjaan' => 'nullable|string|max:5000',
            'periode_mulai' => 'required|date',
            'periode_selesai' => 'required|date|after:periode_mulai',
            'link_rekrutmen' => 'nullable|url|max:255',

            'catatan_mahasiswa' => 'nullable|string|max:1000',

            'dokumen' => 'required|array|min:1',
            'dokumen.*.nama_dokumen' => 'required|string|max:255',
            'dokumen.*.jenis_dokumen' => 'nullable|string|max:255',
            'dokumen.*.file' => 'required|file|mimes:pdf|max:5120',
        ], [
            'periode_selesai.after' =>
                'Tanggal selesai harus setelah tanggal mulai.',

            'dokumen.required' =>
                'Minimal satu dokumen harus diunggah.',

            'dokumen.*.nama_dokumen.required' =>
                'Nama dokumen harus diisi.',

            'dokumen.*.file.required' =>
                'Setiap dokumen harus memiliki file.',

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

        $dokumenFiles = $request->file('dokumen', []);
        $fileTersimpan = [];

        try {
            $pengajuan = DB::transaction(function () use (
                $validated,
                $mahasiswa,
                $dokumenFiles,
                &$fileTersimpan
            ) {
                // Simpan data pengajuan
                $pengajuan = PengajuanMagangMandiri::create([
                    'id_mahasiswa' => $mahasiswa->id_mahasiswa,

                    'nama_instansi' => $validated['nama_instansi'],
                    'alamat_instansi' => $validated['alamat_instansi'],
                    'website_instansi' => $validated['website_instansi'] ?? null,
                    'email_instansi' => $validated['email_instansi'] ?? null,

                    'nama_posisi' => $validated['nama_posisi'],
                    'deskripsi_pekerjaan' => $validated['deskripsi_pekerjaan'] ?? null,
                    'periode_mulai' => $validated['periode_mulai'],
                    'periode_selesai' => $validated['periode_selesai'],
                    'link_rekrutmen' => $validated['link_rekrutmen'] ?? null,

                    'catatan_mahasiswa' => $validated['catatan_mahasiswa'] ?? null,

                    // Dosen ditentukan setelah verifikasi Admin
                    'id_dosen' => null,

                    'status' => 'MENUNGGU_VERIFIKASI_ADMIN',
                ]);

                // Simpan seluruh dokumen
                foreach ($validated['dokumen'] as $index => $item) {
                    $file = $dokumenFiles[$index]['file'];

                    $path = $file->store(
                        'dokumen-pengajuan-mandiri/' . $pengajuan->id_pengajuan_mandiri,
                        'public'
                    );

                    $fileTersimpan[] = $path;

                    DokumenPengajuanMandiri::create([
                        'id_pengajuan_mandiri' => $pengajuan->id_pengajuan_mandiri,
                        'nama_dokumen' => $item['nama_dokumen'],
                        'jenis_dokumen' => $item['jenis_dokumen'] ?? null,
                        'url_file' => $path,
                        'tanggal_upload' => now(),
                        'status_verifikasi' => 'MENUNGGU',
                    ]);
                }

                return $pengajuan->load([
                    'mahasiswa',
                    'dokumen',
                ]);
            });

            return response()->json([
                'success' => true,
                'message' => 'Pengajuan magang mandiri berhasil dikirim dan menunggu verifikasi Admin.',
                'data' => $pengajuan,
            ], 201);

        } catch (\Throwable $e) {
            // Hapus file jika transaksi database gagal
            foreach ($fileTersimpan as $path) {
                Storage::disk('public')->delete($path);
            }

            throw $e;
        }
    }

    // Mahasiswa melihat seluruh pengajuan mandirinya
    public function index(Request $request)
    {
        $mahasiswa = $request->user()->mahasiswa;

        if (!$mahasiswa) {
            return response()->json([
                'success' => false,
                'message' => 'Profil mahasiswa tidak ditemukan.',
            ], 404);
        }

        $pengajuan = PengajuanMagangMandiri::with([
            'mahasiswa',
            'dosen',
            'dokumen',
            'screening.admin',
            'screening.dosen',
        ])
            ->where('id_mahasiswa', $mahasiswa->id_mahasiswa)
            ->orderByDesc('created_at')
            ->get();

        return response()->json([
            'success' => true,
            'total' => $pengajuan->count(),
            'data' => $pengajuan,
        ]);
    }

    // Mahasiswa melihat detail salah satu pengajuan miliknya
    public function show(Request $request, $id)
    {
        $mahasiswa = $request->user()->mahasiswa;

        if (!$mahasiswa) {
            return response()->json([
                'success' => false,
                'message' => 'Profil mahasiswa tidak ditemukan.',
            ], 404);
        }

        $pengajuan = PengajuanMagangMandiri::with([
            'mahasiswa',
            'dosen',
            'dokumen',
            'screening.admin',
            'screening.dosen',
        ])
            ->where('id_pengajuan_mandiri', $id)
            ->where('id_mahasiswa', $mahasiswa->id_mahasiswa)
            ->first();

        if (!$pengajuan) {
            return response()->json([
                'success' => false,
                'message' => 'Pengajuan magang mandiri tidak ditemukan.',
            ], 404);
        }

        return response()->json([
            'success' => true,
            'data' => $pengajuan,
        ]);
    }
}
