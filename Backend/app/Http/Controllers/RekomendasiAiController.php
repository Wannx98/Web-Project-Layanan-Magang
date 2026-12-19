<?php

namespace App\Http\Controllers;

use App\Services\RekomendasiAiService;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Validation\ValidationException;
use Throwable;

class RekomendasiAiController extends Controller
{
    public function __construct(
        protected RekomendasiAiService $rekomendasiAiService
    ) {}

    /**
     * Membuat rekomendasi mata kuliah berdasarkan program magang.
     */
    public function generate(Request $request): JsonResponse
    {
        $request->validate([
            'id_program' => [
                'required',
                'integer',
                'exists:program_magang,id_program',
            ],
        ]);

        $mahasiswa = $request->user()->mahasiswa;

        if (!$mahasiswa) {
            return response()->json([
                'message' => 'Profil mahasiswa tidak ditemukan.',
            ], 404);
        }

        try {
            $hasil = $this->rekomendasiAiService->buatRekomendasi(
                $mahasiswa->id_mahasiswa,
                (int) $request->id_program
            );

            return response()->json([
                'message' => 'Rekomendasi berhasil dibuat.',
                'data' => $hasil,
            ], 201);

        } catch (ValidationException $e) {
            throw $e;

        } catch (Throwable $e) {
            report($e);

            return response()->json([
                'message' => 'Gagal membuat rekomendasi AI.',
                'error' => app()->environment('local')
                    ? $e->getMessage()
                    : 'Terjadi kesalahan pada server.',
            ], 500);
        }
    }
}
