<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\ProgramMagangController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\AdminController;
use App\Http\Controllers\DosenController;
use App\Http\Controllers\MahasiswaController;
use App\Http\Controllers\InstansiController;
use App\Http\Controllers\RekomendasiAiController;
use App\Http\Controllers\AdminMataKuliahController;

Route::get('/tes', function () {
    return response()->json([
        'message' => 'Halo! ini api pertama'
    ]);
});

Route::get('/program-magang', [ProgramMagangController::class, 'index']);

// Regist Login logout and display user info API
    //Mahasiswa regist
Route::post('/register', [AuthController::class, 'register']);
    //instansi regist
Route::post('/register-instansi', [AuthController::class, 'registerInstansi']);

Route::post('/login', [AuthController::class, 'login']);

Route::middleware('auth:sanctum')->post('/logout', [AuthController::class, 'logout']);

Route::middleware('auth:sanctum')->get('/me', [AuthController::class, 'me']);

//Auth role section

     //Mahasiswaa
Route::middleware(['auth:sanctum', 'role:mahasiswa'])->get('/mahasiswa/dashboard', function (Request $request) {
    return response()->json([
        'message' => 'Selamat datang mahasiswa!',
        'user' => $request->user()->name,
    ]);
});

Route::middleware(['auth:sanctum', 'role:mahasiswa'])->get(
    '/mahasiswa/profile',
    [MahasiswaController::class, 'profile']
);

     //Dosen
Route::middleware(['auth:sanctum', 'role:dosen'])->get('/dosen/dashboard', function (Request $request) {
    return response()->json([
        'message' => 'Selamat datang Dosen!',
        'user' => $request->user()->name,
        'role' => $request->user()->role,
    ]);
});
        //profile
Route::middleware(['auth:sanctum', 'role:dosen'])->get(
    '/dosen/profile',
    [DosenController::class, 'profile']
);
        //Data mahasiswa bimbingan
Route::middleware(['auth:sanctum', 'role:dosen'])->get(
    '/dosen/mahasiswa-bimbingan',
    [DosenController::class, 'mahasiswaBimbingan']
);

    //Add cpmk to matkul
Route::middleware(['auth:sanctum', 'role:dosen'])->post(
    '/dosen/mata-kuliah/{id}/cpmk',
    [DosenController::class, 'storeCpmk']
);
    //Edit cpmk
Route::middleware(['auth:sanctum', 'role:dosen'])->put(
    '/dosen/cpmk/{id}',
    [DosenController::class, 'updateCpmk']
);
    //Delete cpmk
Route::middleware(['auth:sanctum', 'role:dosen'])->delete(
    '/dosen/cpmk/{id}',
    [DosenController::class, 'deleteCpmk']
);

    //==================Instansi ===================================

        //pengajuan progrram magang
Route::middleware(['auth:sanctum', 'role:instansi'])->post(
    '/instansi/program-magang',
    [InstansiController::class, 'ajukanProgramMagang']
);
        //daftar ppengajuan
Route::middleware(['auth:sanctum', 'role:instansi'])->get(
    '/instansi/program-magang',
    [InstansiController::class, 'daftarProgramSaya']
);
        //edit program magang
Route::middleware(['auth:sanctum', 'role:instansi'])->put(
    '/instansi/program-magang/{id}',
    [InstansiController::class, 'updateProgramMagang']
);
        //Hapus program magang
Route::middleware(['auth:sanctum', 'role:instansi'])->delete(
    '/instansi/program-magang/{id}',
    [InstansiController::class, 'hapusProgramMagang']
);


     //===================================Admin SECTION================================================================================
Route::middleware(['auth:sanctum', 'role:admin'])->get('/admin/dashboard', function (Request $request) {
    return response()->json([
        'message' => 'Selamat datang Admin!',
        'user' => $request->user()->name,
        'role' => $request->user()->role,
    ]);
});

        //Admin Create Dosen account func

Route::middleware(['auth:sanctum', 'role:admin'])->post(
    '/admin/create-dosen',
    [AdminController::class, 'createDosen']
);
        //Admin Assing Mahasiswa bimbingan ke dosen
Route::middleware(['auth:sanctum', 'role:admin'])->put(
    '/admin/assign-dosen-pembimbing',
    [AdminController::class, 'assignDosenPembimbing']
);
        //Admin Minta data mahasiswa 
Route::middleware(['auth:sanctum', 'role:admin'])->get(
    '/admin/mahasiswa-dpa',
    [AdminController::class, 'daftarMahasiswaDpa']
);

        // Admin membuat program magang
Route::middleware(['auth:sanctum', 'role:admin'])->post(
    '/admin/program-magang',
    [AdminController::class, 'createProgramMagang']
);
        //Admin Get list program magang
Route::middleware(['auth:sanctum', 'role:admin'])->get(
    '/admin/program-magang',
    [AdminController::class, 'daftarProgramMagang']
);
        //Admin review Program magang
Route::middleware(['auth:sanctum', 'role:admin'])->put(
    '/admin/program-magang/{id}/review',
    [AdminController::class, 'reviewProgramMagang']
);
    // Admin - Manajemen Mata Kuliah
Route::middleware(['auth:sanctum', 'role:admin'])->get(
    '/admin/mata-kuliah',
    [AdminMataKuliahController::class, 'index']
);
    //Admin show detail per matkul
Route::middleware(['auth:sanctum', 'role:admin'])->get(
    '/admin/mata-kuliah/{id}',
    [AdminMataKuliahController::class, 'show']
);
   // Update matkul
Route::middleware(['auth:sanctum', 'role:admin'])->put(
    '/admin/mata-kuliah/{id}',
    [AdminMataKuliahController::class, 'update']
);

// Admin: melihat daftar pengajuan CPMK
Route::middleware(['auth:sanctum', 'role:admin'])->get(
    '/admin/pengajuan-cpmk',
    [AdminMataKuliahController::class, 'pengajuanCpmk']
);

// Admin: melihat detail pengajuan CPMK
Route::middleware(['auth:sanctum', 'role:admin'])->get(
    '/admin/pengajuan-cpmk/{id}',
    [AdminMataKuliahController::class, 'showPengajuanCpmk']
);

// Admin: menyetujui atau menolak pengajuan CPMK
Route::middleware(['auth:sanctum', 'role:admin'])->put(
    '/admin/pengajuan-cpmk/{id}/review',
    [AdminMataKuliahController::class, 'reviewCpmk']
);
//====================AII SECTION==============================================

    // Mahasiswa - Generate rekomendasi AI
Route::middleware(['auth:sanctum', 'role:mahasiswa'])->post(
    '/mahasiswa/rekomendasi-ai',
    [RekomendasiAiController::class, 'generate']
);