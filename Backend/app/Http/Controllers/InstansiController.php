<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\ProgramMagang;

class InstansiController extends Controller
{
    public function ajukanProgramMagang(Request $request)
    {
        // 1. Validasi data program
        $validated = $request->validate([
            'nama_program' => 'required|string|max:150',
            'deskripsi_pekerjaan' => 'nullable|string',
            'periode_mulai' => 'nullable|date',
            'periode_selesai' => 'nullable|date|after_or_equal:periode_mulai',
            'persyaratan' => 'nullable|string',
            'link_rekrutmen' => 'nullable|url|max:500',
        ]);

        // 2. Ambil profil Instansi dari akun yang sedang login
        $instansi = $request->user()->instansi;

        if (!$instansi) {
            return response()->json([
                'message' => 'Profil Instansi tidak ditemukan!',
            ], 404);
        }

        // 3. Simpan pengajuan program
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

        // 4. Kirim response
        return response()->json([
            'message' => 'Pengajuan program magang berhasil dikirim!',
            'data' => $program->load('instansi:id_instansi,nama_instansi'),
        ], 201);
    }

    public function daftarProgramSaya(Request $request)
    {
        // Ambil profil Instansi dari akun yang sedang login
        $instansi = $request->user()->instansi;

        if (!$instansi) {
            return response()->json([
                'message' => 'Profil Instansi tidak ditemukan!',
            ], 404);
        }

        // Ambil hanya program milik Instansi tersebut
        $program = ProgramMagang::with('instansi:id_instansi,nama_instansi')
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

        $validated = $request->validate([
            'nama_program' => 'required|string|max:150',
            'deskripsi_pekerjaan' => 'nullable|string',
            'periode_mulai' => 'nullable|date',
            'periode_selesai' => 'nullable|date|after_or_equal:periode_mulai',
            'persyaratan' => 'nullable|string',
            'link_rekrutmen' => 'nullable|url|max:500',
        ]);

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

        return response()->json([
            'message' => 'Program berhasil diperbarui dan dikirim ulang untuk pemeriksaan Admin!',
            'data' => $program->load('instansi:id_instansi,nama_instansi'),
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



}
