<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\ProgramMagang;
use Illuminate\Support\Facades\DB;
use App\Models\PengajuanMagang;

class InstansiController extends Controller
{
    public function ajukanProgramMagang(Request $request)
    {
        // 1. Validasi data program dan dokumen persyaratan
        $validated = $request->validate([
            'nama_program' => 'required|string|max:150',
            'deskripsi_pekerjaan' => 'nullable|string',
            'periode_mulai' => 'nullable|date',
            'periode_selesai' => 'nullable|date|after_or_equal:periode_mulai',
            'persyaratan' => 'nullable|string',
            'link_rekrutmen' => 'nullable|url|max:500',

            'dokumen_persyaratan' => 'required|array|min:1',
            'dokumen_persyaratan.*.nama_dokumen' => 'required|string|max:100',
            'dokumen_persyaratan.*.deskripsi' => 'nullable|string',
            'dokumen_persyaratan.*.wajib' => 'required|boolean',
        ]);

        // 2. Ambil profil Instansi
        $instansi = $request->user()->instansi;

        if (!$instansi) {
            return response()->json([
                'message' => 'Profil Instansi tidak ditemukan!',
            ], 404);
        }

        // 3. Simpan program dan dokumen dalam satu transaksi
        $program = DB::transaction(function () use ($instansi, $validated) {

            $program = ProgramMagang::create([
                'id_instansi' => $instansi->id_instansi,
                'nama_program' => $validated['nama_program'],
                'deskripsi_pekerjaan' => $validated['deskripsi_pekerjaan'] ?? null,
                'periode_mulai' => $validated['periode_mulai'] ?? null,
                'periode_selesai' => $validated['periode_selesai'] ?? null,
                'persyaratan' => $validated['persyaratan'] ?? null,
                'link_rekrutmen' => $validated['link_rekrutmen'] ?? null,

                'status_program' => 'AKTIF',
                'sumber_program' => 'INSTANSI',
                'status_pengajuan' => 'MENUNGGU',
            ]);

            foreach ($validated['dokumen_persyaratan'] as $dokumen) {
                $program->dokumenPersyaratans()->create([
                    'nama_dokumen' => $dokumen['nama_dokumen'],
                    'deskripsi' => $dokumen['deskripsi'] ?? null,
                    'wajib' => $dokumen['wajib'],
                ]);
            }

            return $program;
        });

        // 4. Kirim response
        return response()->json([
            'message' => 'Pengajuan program magang berhasil dikirim!',
            'data' => $program->load([
                'instansi:id_instansi,nama_instansi',
                'dokumenPersyaratans',
            ]),
        ], 201);
    }

    public function daftarProgramSaya(Request $request)
    {
        // 1. Ambil profil Instansi
        $instansi = $request->user()->instansi;

        if (!$instansi) {
            return response()->json([
                'message' => 'Profil Instansi tidak ditemukan!',
            ], 404);
        }

        // 2. Ambil program milik Instansi beserta dokumennya
        $program = ProgramMagang::with([
            'instansi:id_instansi,nama_instansi',
            'dokumenPersyaratans',
        ])
            ->where('id_instansi', $instansi->id_instansi)
            ->orderBy('id_program', 'desc')
            ->get();

        return response()->json([
            'message' => 'Berhasil mengambil daftar program milik Instansi!',
            'total' => $program->count(),
            'data' => $program,
        ], 200);
    }

    
    public function updateProgramMagang(Request $request, $id)
    {
        $instansi = $request->user()->instansi;

        if (!$instansi) {
            return response()->json([
                'message' => 'Profil Instansi tidak ditemukan!',
            ], 404);
        }

        $program = ProgramMagang::where('id_program', $id)
            ->where('id_instansi', $instansi->id_instansi)
            ->first();

        if (!$program) {
            return response()->json([
                'message' => 'Program tidak ditemukan atau bukan milik Instansi ini!',
            ], 404);
        }

        // 1. Validasi data program dan dokumen persyaratan
        $validated = $request->validate([
            'nama_program' => 'required|string|max:150',
            'deskripsi_pekerjaan' => 'nullable|string',
            'periode_mulai' => 'nullable|date',
            'periode_selesai' => 'nullable|date|after_or_equal:periode_mulai',
            'persyaratan' => 'nullable|string',
            'link_rekrutmen' => 'nullable|url|max:500',

            'dokumen_persyaratan' => 'required|array|min:1',
            'dokumen_persyaratan.*.nama_dokumen' => 'required|string|max:100',
            'dokumen_persyaratan.*.deskripsi' => 'nullable|string',
            'dokumen_persyaratan.*.wajib' => 'required|boolean',
        ]);

        // 2. Update program dan sinkronisasi dokumen
        DB::transaction(function () use ($program, $validated) {

            $program->update([
                'nama_program' => $validated['nama_program'],
                'deskripsi_pekerjaan' => $validated['deskripsi_pekerjaan'] ?? null,
                'periode_mulai' => $validated['periode_mulai'] ?? null,
                'periode_selesai' => $validated['periode_selesai'] ?? null,
                'persyaratan' => $validated['persyaratan'] ?? null,
                'link_rekrutmen' => $validated['link_rekrutmen'] ?? null,

                // Perubahan harus diperiksa ulang oleh Admin
                'status_pengajuan' => 'MENUNGGU',
                'id_admin_pemeriksa' => null,
                'catatan_admin' => null,
            ]);

            // Hapus daftar dokumen lama
            $program->dokumenPersyaratans()->delete();

            // Simpan daftar dokumen terbaru
            foreach ($validated['dokumen_persyaratan'] as $dokumen) {
                $program->dokumenPersyaratans()->create([
                    'nama_dokumen' => $dokumen['nama_dokumen'],
                    'deskripsi' => $dokumen['deskripsi'] ?? null,
                    'wajib' => $dokumen['wajib'],
                ]);
            }
        });

        // 3. Kirim response
        return response()->json([
            'message' => 'Program dan dokumen persyaratan berhasil diperbarui dan dikirim ulang untuk pemeriksaan Admin!',
            'data' => $program->load([
                'instansi:id_instansi,nama_instansi',
                'dokumenPersyaratans',
            ]),
        ], 200);
    }


    public function hapusProgramMagang(Request $request, $id)
    {
        $instansi = $request->user()->instansi;

        if (!$instansi) {
            return response()->json([
                'message' => 'Profil Instansi tidak ditemukan!',
            ], 404);
        }

        $program = ProgramMagang::where('id_program', $id)
            ->where('id_instansi', $instansi->id_instansi)
            ->first();

        if (!$program) {
            return response()->json([
                'message' => 'Program tidak ditemukan atau bukan milik Instansi ini!',
            ], 404);
        }

        if ($program->status_pengajuan !== 'MENUNGGU') {
            return response()->json([
                'message' => 'Hanya program yang masih menunggu pemeriksaan yang boleh dihapus!',
            ], 422);
        }

        $program->delete();

        return response()->json([
            'message' => 'Pengajuan program magang berhasil dihapus!',
        ], 200);
    }
    public function daftarKandidat(Request $request)
    {
        $instansi = $request->user()->instansi;

        if (!$instansi) {
            return response()->json([
                'message' => 'Data instansi tidak ditemukan.'
            ], 404);
        }

        $kandidat = PengajuanMagang::with([
            'mahasiswa:id_mahasiswa,nim,nama,email,prodi,angkatan',
            'program:id_program,id_instansi,nama_program',
            'dokumenPengajuans:id_dokumen,id_pengajuan,nama_dokumen,jenis_dokumen,url_file,tanggal_upload,status_verifikasi',
            'screenings:id_screening,id_pengajuan,id_dosen,id_admin,tanggal_screening,hasil,catatan',
        ])
        ->where('status', 'MENUNGGU_KONFIRMASI_INSTANSI')
        ->whereHas('program', function ($query) use ($instansi) {
            $query->where('id_instansi', $instansi->id_instansi);
        })
        ->orderByDesc('tanggal_pengajuan')
        ->get();

        return response()->json([
            'message' => 'Daftar kandidat berhasil diambil.',
            'total' => $kandidat->count(),
            'data' => $kandidat,
        ]);
    }
}
