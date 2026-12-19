<?php

namespace App\Http\Controllers;

use App\Models\MataKuliah;
use App\Models\Cpmk;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AdminMataKuliahController extends Controller
{
    /**
     * Menampilkan daftar mata kuliah.
     */
    public function index(Request $request): JsonResponse
    {
        $query = MataKuliah::query()
            ->withCount('cpmks');

        if ($request->filled('prodi')) {
            $query->where('prodi', $request->prodi);
        }

        if ($request->filled('semester')) {
            $query->where('semester', $request->semester);
        }

        $mataKuliah = $query
            ->orderBy('semester')
            ->orderBy('kode_mk')
            ->get();

        return response()->json([
            'message' => 'Daftar mata kuliah berhasil diambil.',
            'total' => $mataKuliah->count(),
            'data' => $mataKuliah,
        ]);
    }

    /**
     * Menampilkan detail mata kuliah beserta CPMK.
     */
    public function show($id): JsonResponse
    {
        $mataKuliah = MataKuliah::with('cpmks')
            ->find($id);

        if (!$mataKuliah) {
            return response()->json([
                'message' => 'Mata kuliah tidak ditemukan.',
            ], 404);
        }

        return response()->json([
            'message' => 'Detail mata kuliah berhasil diambil.',
            'data' => $mataKuliah,
        ]);
    }

    /**
     * Memperbarui data mata kuliah.
     */
    public function update(Request $request, $id): JsonResponse
    {
        $mataKuliah = MataKuliah::find($id);

        if (!$mataKuliah) {
            return response()->json([
                'message' => 'Mata kuliah tidak ditemukan.',
            ], 404);
        }

        $validated = $request->validate([
            'kode_mk' => 'sometimes|required|string|max:20',
            'nama_mk' => 'sometimes|required|string|max:255',
            'sks' => 'sometimes|required|integer|min:1|max:6',
            'semester' => 'sometimes|nullable|integer|min:1|max:8',
            'prodi' => 'sometimes|required|string|max:100',
            'status_data' => 'sometimes|required|in:DRAFT,TERVERIFIKASI',
        ]);

        $mataKuliah->update($validated);

        return response()->json([
            'message' => 'Mata kuliah berhasil diperbarui.',
            'data' => $mataKuliah,
        ]);
    }

    /**
     * Menampilkan daftar pengajuan CPMK dari dosen.
     */
    public function pengajuanCpmk(Request $request): JsonResponse
    {
        $query = Cpmk::with([
            'mataKuliah',
            'dosenPengaju',
        ])
            ->whereNotNull('id_dosen_pengaju')
            ->where('status_data', 'DRAFT');

        if ($request->filled('id_mk')) {
            $query->where('id_mk', $request->id_mk);
        }

        $pengajuan = $query
            ->orderBy('id_mk')
            ->orderBy('id_cpmk')
            ->get();

        return response()->json([
            'message' => 'Daftar pengajuan CPMK berhasil diambil.',
            'total' => $pengajuan->count(),
            'data' => $pengajuan,
        ]);
    }

    /**
     * Menampilkan detail satu pengajuan CPMK.
     */
    public function showPengajuanCpmk($id): JsonResponse
    {
        $cpmk = Cpmk::with([
            'mataKuliah',
            'dosenPengaju',
        ])
            ->whereNotNull('id_dosen_pengaju')
            ->find($id);

        if (!$cpmk) {
            return response()->json([
                'message' => 'Pengajuan CPMK tidak ditemukan.',
            ], 404);
        }

        return response()->json([
            'message' => 'Detail pengajuan CPMK berhasil diambil.',
            'data' => $cpmk,
        ]);
    }

    /**
     * Admin menyetujui atau menolak pengajuan CPMK.
     */
    public function reviewCpmk(Request $request, $id): JsonResponse
    {
        $admin = $request->user()->adminProdi;

        if (!$admin) {
            return response()->json([
                'message' => 'Profil Admin Prodi tidak ditemukan.',
            ], 404);
        }

        $cpmk = Cpmk::where('id_cpmk', $id)
            ->whereNotNull('id_dosen_pengaju')
            ->where('status_data', 'DRAFT')
            ->first();

        if (!$cpmk) {
            return response()->json([
                'message' => 'Pengajuan CPMK tidak ditemukan atau sudah diperiksa.',
            ], 404);
        }

        $validated = $request->validate([
            'status_data' => [
                'required',
                Rule::in(['TERVERIFIKASI', 'DITOLAK']),
            ],
            'catatan_admin' => 'required|string|max:2000',
        ]);

        $cpmk->update([
            'status_data' => $validated['status_data'],
            'id_admin_pemeriksa' => $admin->id_admin,
            'catatan_admin' => $validated['catatan_admin'],
        ]);

        return response()->json([
            'message' => $validated['status_data'] === 'TERVERIFIKASI'
                ? 'CPMK berhasil diverifikasi.'
                : 'Pengajuan CPMK berhasil ditolak.',
            'data' => $cpmk->load([
                'mataKuliah',
                'dosenPengaju',
                'adminPemeriksa',
            ]),
        ]);
    }
}
