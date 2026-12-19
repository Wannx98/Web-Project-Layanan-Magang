<?php

namespace App\Http\Controllers;

use App\Models\MataKuliah;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use App\Models\Cpmk;

class AdminMataKuliahController extends Controller
{
    /**
     * Menampilkan daftar mata kuliah.
     */
    public function index(Request $request): JsonResponse
    {
        $query = MataKuliah::query()
            ->withCount('cpmks');

        // Filter berdasarkan program studi
        if ($request->filled('prodi')) {
            $query->where('prodi', $request->prodi);
        }

        // Filter berdasarkan semester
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

}