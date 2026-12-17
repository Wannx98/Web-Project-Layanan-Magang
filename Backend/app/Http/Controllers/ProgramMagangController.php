<?php

namespace App\Http\Controllers;

use App\Models\ProgramMagang;
use Illuminate\Http\Request;

class ProgramMagangController extends Controller
{
    public function index()
    {
        $program = ProgramMagang::with('instansi:id_instansi,nama_instansi')
            ->where('status_pengajuan', 'DISETUJUI')
            ->where('status_program', 'AKTIF')
            ->get();

        return response()->json([
            'success' => true,
            'total' => $program->count(),
            'data' => $program
        ]);
    }
}
