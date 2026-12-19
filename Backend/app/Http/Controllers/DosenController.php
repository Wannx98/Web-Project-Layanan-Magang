<?php

namespace App\Http\Controllers;

use App\Models\MataKuliah;
use App\Models\Cpmk;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Validation\Rule;

class DosenController extends Controller
{
    public function profile(Request $request)
    {
        // Ambil akun Dosen yang sedang login
        $user = $request->user();

        // Ambil profil Dosen berdasarkan relasi user_id
        $dosen = $user->dosen;

        // Kalau akun tidak memiliki profil Dosen
        if (!$dosen) {
            return response()->json([
                'message' => 'Profil Dosen tidak ditemukan!'
            ], 404);
        }

        // Kirim data profil Dosen
        return response()->json([
            'message' => 'Berhasil mengambil profil Dosen!',
            'data' => [
                'id_dosen' => $dosen->id_dosen,
                'nidn' => $dosen->nidn,
                'nama' => $dosen->nama,
                'email' => $dosen->email,
            ]
        ], 200);
    }

    public function mahasiswaBimbingan(Request $request)
    {
        $dosen = $request->user()->dosen;

        if (!$dosen) {
            return response()->json([
                'message' => 'Profil Dosen tidak ditemukan!'
            ], 404);
        }

        $mahasiswa = $dosen->mahasiswaBimbingan()
            ->get([
                'id_mahasiswa',
                'nim',
                'nama',
                'email',
                'prodi',
                'angkatan',
            ]);

        return response()->json([
            'message' => 'Berhasil mengambil daftar mahasiswa bimbingan!',
            'total' => $mahasiswa->count(),
            'data' => $mahasiswa,
        ], 200);
    }
                /**
     * Dosen mengajukan CPMK ke mata kuliah.
     */
    public function storeCpmk(Request $request, $id): JsonResponse
    {
        $dosen = $request->user()->dosen;

        if (!$dosen) {
            return response()->json([
                'message' => 'Profil Dosen tidak ditemukan.',
            ], 404);
        }

        $mataKuliah = MataKuliah::find($id);

        if (!$mataKuliah) {
            return response()->json([
                'message' => 'Mata kuliah tidak ditemukan.',
            ], 404);
        }

        $validated = $request->validate([
            'kode_cpmk' => [
                'required',
                'string',
                'max:30',
                Rule::unique('cpmk', 'kode_cpmk')
                    ->where('id_mk', $id),
            ],
            'deskripsi' => 'required|string',
        ]);

        $cpmk = $mataKuliah->cpmks()->create([
            'id_dosen_pengaju' => $dosen->id_dosen,
            'kode_cpmk' => $validated['kode_cpmk'],
            'deskripsi' => $validated['deskripsi'],
            'status_data' => 'DRAFT',
        ]);

        return response()->json([
            'message' => 'Pengajuan CPMK berhasil dikirim.',
            'data' => $cpmk,
        ], 201);
    }

            /**
     * Dosen mengedit CPMK miliknya sendiri.
     */
    public function updateCpmk(Request $request, $id): JsonResponse
    {
        $dosen = $request->user()->dosen;

        if (!$dosen) {
            return response()->json([
                'message' => 'Profil Dosen tidak ditemukan.',
            ], 404);
        }

        $cpmk = Cpmk::where('id_cpmk', $id)
            ->where('id_dosen_pengaju', $dosen->id_dosen)
            ->where('status_data', 'DRAFT')
            ->first();

        if (!$cpmk) {
            return response()->json([
                'message' => 'CPMK tidak ditemukan atau bukan milik Anda.',
            ], 404);
        }

        $validated = $request->validate([
            'kode_cpmk' => [
                'sometimes',
                'required',
                'string',
                'max:30',
                Rule::unique('cpmk', 'kode_cpmk')
                    ->where('id_mk', $cpmk->id_mk)
                    ->ignore($cpmk->id_cpmk, 'id_cpmk'),
            ],
            'deskripsi' => 'sometimes|required|string',
        ]);

        $cpmk->update($validated);

        return response()->json([
            'message' => 'CPMK berhasil diperbarui.',
            'data' => $cpmk,
        ]);
    }
    
            /**
     * Dosen menghapus pengajuan CPMK miliknya sendiri.
     */
    public function deleteCpmk(Request $request, $id): JsonResponse
    {
        $dosen = $request->user()->dosen;

        if (!$dosen) {
            return response()->json([
                'message' => 'Profil Dosen tidak ditemukan.',
            ], 404);
        }

        $cpmk = Cpmk::where('id_cpmk', $id)
            ->where('id_dosen_pengaju', $dosen->id_dosen)
            ->where('status_data', 'DRAFT')
            ->first();

        if (!$cpmk) {
            return response()->json([
                'message' => 'CPMK tidak ditemukan atau bukan milik Anda.',
            ], 404);
        }

        $cpmk->delete();

        return response()->json([
            'message' => 'Pengajuan CPMK berhasil dihapus.',
        ]);
    }
}
