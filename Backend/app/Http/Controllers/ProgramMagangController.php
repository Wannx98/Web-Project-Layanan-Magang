<?php

namespace App\Http\Controllers;

use App\Models\ProgramMagang;
use Illuminate\Http\Request;

class ProgramMagangController extends Controller
{
    // Menampilkan daftar program magang
    public function index()
    {
        $program = ProgramMagang::with([
            'instansi:id_instansi,nama_instansi',
            'dokumenPersyaratans',
        ])
            ->where('status_pengajuan', 'DISETUJUI')
            ->where('status_program', 'AKTIF')
            ->get();

        return response()->json([
            'success' => true,
            'total' => $program->count(),
            'data' => $program,
        ]);
    }

    // Menampilkan detail satu program magang
    public function show($id)
    {
        $program = ProgramMagang::with([
            'instansi:id_instansi,nama_instansi',
            'dokumenPersyaratans',
        ])
            ->where('status_pengajuan', 'DISETUJUI')
            ->where('status_program', 'AKTIF')
            ->find($id);

        if (!$program) {
            return response()->json([
                'success' => false,
                'message' => 'Program magang tidak ditemukan.',
            ], 404);
        }

        return response()->json([
            'success' => true,
            'message' => 'Berhasil mengambil detail program magang.',
            'data' => $program,
        ]);
    }
}
