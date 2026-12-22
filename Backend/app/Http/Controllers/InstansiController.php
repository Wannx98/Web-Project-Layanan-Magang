<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\ProgramMagang;
use Illuminate\Support\Facades\DB;
use App\Models\PengajuanMagang;
use App\Models\Screening;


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
    
    // ========================================
    // INSTANSI - DAFTAR PELAMAR
    // ========================================
    public function daftarKandidat(Request $request)
    {
        $instansi = $request->user()->instansi;

        if (!$instansi) {
            return response()->json([
                'message' => 'Data instansi tidak ditemukan.',
            ], 404);
        }

        $kandidat = PengajuanMagang::with([
            'mahasiswa:id_mahasiswa,nim,nama,email,prodi,angkatan',
            'program:id_program,id_instansi,nama_program',
            'dokumenPengajuans',
            'screenings.adminProdi',
            'screenings.dosen',
            'screenings.instansi',
        ])
        ->whereIn('status', [
            'DISETUJUI_ADMIN',
            'DITERIMA_INSTANSI',
            'DITOLAK_INSTANSI',
        ])
        ->whereHas('screenings', function ($query) {
            $query->whereNotNull('id_admin')
                ->where('hasil', 'DISETUJUI');
        })
        ->whereHas('screenings', function ($query) {
            $query->whereNotNull('id_dosen')
                ->where('hasil', 'DISETUJUI');
        })
        ->whereHas('program', function ($query) use ($instansi) {
            $query->where('id_instansi', $instansi->id_instansi);
        })
        ->orderByDesc('tanggal_pengajuan')
        ->get();

        return response()->json([
            'message' => 'Daftar pelamar magang berhasil diambil.',
            'total' => $kandidat->count(),
            'data' => $kandidat,
        ], 200);
    }


    // ========================================
    // INSTANSI - DETAIL PELAMAR
    // ========================================
    public function detailKandidat(Request $request, $id)
    {
        $instansi = $request->user()->instansi;

        if (!$instansi) {
            return response()->json([
                'message' => 'Data instansi tidak ditemukan.',
            ], 404);
        }

        $kandidat = PengajuanMagang::with([
            'mahasiswa.dosenPembimbing',
            'program.instansi',
            'program.dokumenPersyaratans',
            'dokumenPengajuans.dokumenPersyaratan',
            'screenings.adminProdi',
            'screenings.dosen',
            'screenings.instansi',
        ])
        ->where('id_pengajuan', $id)
        ->whereIn('status', [
            'DISETUJUI_ADMIN',
            'DITERIMA_INSTANSI',
            'DITOLAK_INSTANSI',
        ])
        ->whereHas('screenings', function ($query) {
            $query->whereNotNull('id_admin')
                ->where('hasil', 'DISETUJUI');
        })
        ->whereHas('screenings', function ($query) {
            $query->whereNotNull('id_dosen')
                ->where('hasil', 'DISETUJUI');
        })
        ->whereHas('program', function ($query) use ($instansi) {
            $query->where('id_instansi', $instansi->id_instansi);
        })
        ->first();

        if (!$kandidat) {
            return response()->json([
                'message' => 'Pelamar tidak ditemukan atau belum melewati seluruh screening.',
            ], 404);
        }

        return response()->json([
            'message' => 'Detail pelamar berhasil diambil.',
            'data' => $kandidat,
        ], 200);
    }


    // ========================================
    // INSTANSI - REVIEW PELAMAR
    // ========================================
    public function reviewKandidat(Request $request, $id)
    {
        $instansi = $request->user()->instansi;

        if (!$instansi) {
            return response()->json([
                'message' => 'Data instansi tidak ditemukan.',
            ], 404);
        }

        $validated = $request->validate([
            'hasil' => 'required|in:DISETUJUI,DITOLAK',
            'catatan' => 'required_if:hasil,DITOLAK|nullable|string|max:1000',
        ], [
            'hasil.required' => 'Keputusan wajib dipilih.',
            'hasil.in' => 'Keputusan tidak valid.',
            'catatan.required_if' => 'Catatan wajib diisi jika pelamar ditolak.',
        ]);

        $hasil = $validated['hasil'];

        $result = DB::transaction(function () use (
            $id,
            $instansi,
            $validated,
            $hasil
        ) {
            $pengajuan = PengajuanMagang::where(
                'id_pengajuan',
                $id
            )->lockForUpdate()->first();

            if (!$pengajuan) {
                return 'NOT_FOUND';
            }

            $programMilikInstansi = ProgramMagang::where(
                'id_program',
                $pengajuan->id_program
            )
            ->where('id_instansi', $instansi->id_instansi)
            ->exists();

            if (!$programMilikInstansi) {
                return 'NOT_FOUND';
            }

            if ($pengajuan->status !== 'DISETUJUI_ADMIN') {
                return 'INVALID_STATUS';
            }

            $adminApproved = Screening::where('id_pengajuan', $id)
                ->whereNotNull('id_admin')
                ->where('hasil', 'DISETUJUI')
                ->exists();

            $dosenApproved = Screening::where('id_pengajuan', $id)
                ->whereNotNull('id_dosen')
                ->where('hasil', 'DISETUJUI')
                ->exists();

            if (!$adminApproved || !$dosenApproved) {
                return 'SCREENING_NOT_COMPLETE';
            }

            Screening::create([
                'id_pengajuan' => $id,
                'id_dosen' => null,
                'id_admin' => null,
                'id_instansi' => $instansi->id_instansi,
                'tanggal_screening' => now()->toDateString(),
                'hasil' => $hasil,
                'catatan' => $validated['catatan'] ?? null,
            ]);

            $pengajuan->update([
                'status' => $hasil === 'DISETUJUI'
                    ? 'DITERIMA_INSTANSI'
                    : 'DITOLAK_INSTANSI',
            ]);

            return $pengajuan->fresh([
                'mahasiswa',
                'program.instansi',
                'dokumenPengajuans.dokumenPersyaratan',
                'screenings.adminProdi',
                'screenings.dosen',
                'screenings.instansi',
            ]);
        });

        if ($result === 'NOT_FOUND') {
            return response()->json([
                'message' => 'Pelamar tidak ditemukan.',
            ], 404);
        }

        if ($result === 'INVALID_STATUS') {
            return response()->json([
                'message' => 'Pelamar tidak sedang menunggu keputusan Instansi.',
            ], 422);
        }

        if ($result === 'SCREENING_NOT_COMPLETE') {
            return response()->json([
                'message' => 'Screening Dosen dan Admin belum lengkap.',
            ], 422);
        }

        return response()->json([
            'message' => 'Keputusan Instansi berhasil disimpan.',
            'data' => $result,
        ], 200);
    }


    public function profile(Request $request)
    {
        $instansi = $request->user()->instansi;

        if (!$instansi) {
            return response()->json([
                'message' => 'Profil Instansi tidak ditemukan.',
            ], 404);
        }

        return response()->json([
            'message' => 'Berhasil mengambil profil Instansi.',
            'data' => $instansi->load('user:id,name,email'),
        ], 200);
    }

    public function updateProfile(Request $request)
    {
        $instansi = $request->user()->instansi;

        if (!$instansi) {
            return response()->json([
                'message' => 'Profil Instansi tidak ditemukan.',
            ], 404);
        }

        $validated = $request->validate([
            'nama_instansi' => 'required|string|max:150',
            'alamat' => 'required|string|max:1000',
            'website' => 'nullable|url|max:255',
            'kontak_email' => 'required|email|max:255',
        ], [
            'nama_instansi.required' => 'Nama instansi wajib diisi.',
            'alamat.required' => 'Alamat instansi wajib diisi.',
            'website.url' => 'Format website tidak valid.',
            'kontak_email.required' => 'Email kontak wajib diisi.',
            'kontak_email.email' => 'Format email kontak tidak valid.',
        ]);

        $instansi->update($validated);

        return response()->json([
            'message' => 'Profil Instansi berhasil diperbarui.',
            'data' => $instansi->fresh()->load('user:id,name,email'),
        ], 200);
    }


}
