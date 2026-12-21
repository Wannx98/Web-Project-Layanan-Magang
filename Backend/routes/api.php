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
use App\Http\Controllers\PengajuanMagangController;
use App\Http\Controllers\PengajuanMagangMandiriController;

Route::get('/tes', function () {
    return response()->json([
        'message' => 'Halo! ini api pertama'
    ]);
});
// get all program magang
Route::get('/program-magang', [ProgramMagangController::class, 'index']);
//info detail per program
Route::get('/program-magang/{id}', [ProgramMagangController::class, 'show']);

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

// Mahasiswa - Mengajukan program magang
Route::middleware(['auth:sanctum', 'role:mahasiswa'])->post(
    '/mahasiswa/pengajuan-magang',
    [PengajuanMagangController::class, 'store']
);

// Mahasiswa - Melihat daftar pengajuan magang miliknya
Route::middleware(['auth:sanctum', 'role:mahasiswa'])->get(
    '/mahasiswa/pengajuan-magang',
    [PengajuanMagangController::class, 'index']
);
// Mahasiswa - Mengirim ulang pengajuan setelah perbaikan
Route::middleware(['auth:sanctum', 'role:mahasiswa'])->post(
    '/mahasiswa/pengajuan-magang/{id}/resubmit',
    [PengajuanMagangController::class, 'resubmit']
);
// Mahasiswa - Mengajukan magang mandiri
Route::middleware(['auth:sanctum', 'role:mahasiswa'])->post(
    '/mahasiswa/pengajuan-magang-mandiri',
    [PengajuanMagangMandiriController::class, 'store']
);

// Mahasiswa - Melihat daftar pengajuan mandiri
Route::middleware(['auth:sanctum', 'role:mahasiswa'])->get(
    '/mahasiswa/pengajuan-magang-mandiri',
    [PengajuanMagangMandiriController::class, 'index']
);

// Mahasiswa - Melihat detail pengajuan mandiri
Route::middleware(['auth:sanctum', 'role:mahasiswa'])->get(
    '/mahasiswa/pengajuan-magang-mandiri/{id}',
    [PengajuanMagangMandiriController::class, 'show']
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

// Dosen - Melihat pengajuan magang mahasiswa bimbingan
Route::middleware(['auth:sanctum', 'role:dosen'])->get(
    '/dosen/pengajuan-magang',
    [DosenController::class, 'daftarPengajuanMagang']
);

// Dosen - Menyetujui atau menolak pengajuan magang
Route::middleware(['auth:sanctum', 'role:dosen'])->put(
    '/dosen/pengajuan-magang/{id}/screening',
    [DosenController::class, 'screeningPengajuanMagang']
);
// Dosen - Melihat daftar pengajuan magang mandiri
Route::middleware(['auth:sanctum', 'role:dosen'])->get(
    '/dosen/pengajuan-magang-mandiri',
    [DosenController::class, 'daftarPengajuanMagangMandiri']
);

// Dosen - Melihat detail pengajuan magang mandiri
Route::middleware(['auth:sanctum', 'role:dosen'])->get(
    '/dosen/pengajuan-magang-mandiri/{id}',
    [DosenController::class, 'showPengajuanMagangMandiri']
);

// Dosen - Screening pengajuan magang mandiri
Route::middleware(['auth:sanctum', 'role:dosen'])->put(
    '/dosen/pengajuan-magang-mandiri/{id}/screening',
    [DosenController::class, 'screeningPengajuanMagangMandiri']
);

// Dosen - melihat daftar mata kuliah
Route::middleware(['auth:sanctum', 'role:dosen'])
    ->get('/dosen/mata-kuliah', [DosenController::class, 'daftarMataKuliah']);

// Dosen - melihat CPMK yang pernah diajukan
Route::middleware(['auth:sanctum', 'role:dosen'])
    ->get('/dosen/cpmk', [DosenController::class, 'daftarCpmkSaya']);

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
// Instansi - Melihat daftar mahasiswa yang mengajukan program magang
Route::middleware(['auth:sanctum', 'role:instansi'])->get(
    '/instansi/kandidat',
    [InstansiController::class, 'daftarKandidat']
);
Route::middleware(['auth:sanctum', 'role:instansi'])->group(function () {
    Route::get(
        '/instansi/kandidat/{id}',
        [InstansiController::class, 'detailKandidat']
    );
});

Route::middleware(['auth:sanctum', 'role:instansi'])->put(
    '/instansi/kandidat/{id}/review',
    [InstansiController::class, 'reviewKandidat']
);

Route::middleware(['auth:sanctum', 'role:instansi'])->group(function () {
    Route::get(
        '/instansi/profile',
        [InstansiController::class, 'profile']
    );

    Route::put(
        '/instansi/profile',
        [InstansiController::class, 'updateProfile']
    );
});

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
        // Admin - Melihat daftar dosen untuk penetapan DPA
Route::middleware(['auth:sanctum', 'role:admin'])->get(
    '/admin/dosen',
    [AdminController::class, 'daftarDosen']
);
// Admin - Melihat detail pengajuan magang mandiri
Route::middleware(['auth:sanctum', 'role:admin'])->get(
    '/admin/pengajuan-magang-mandiri/{id}',
    [AdminController::class, 'showPengajuanMagangMandiri']
);
// Admin - Review pengajuan magang mandiri
Route::middleware(['auth:sanctum', 'role:admin'])->put(
    '/admin/pengajuan-magang-mandiri/{id}/review',
    [AdminController::class, 'reviewPengajuanMagangMandiri']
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
    // Admin - Melihat daftar pengajuan magang mandiri
Route::middleware(['auth:sanctum', 'role:admin'])->get(
    '/admin/pengajuan-magang-mandiri',
    [AdminController::class, 'daftarPengajuanMagangMandiri']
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

// Admin - Pengajuan magang reguler
Route::middleware(['auth:sanctum', 'role:admin'])->get(
    '/admin/pengajuan-magang',
    [AdminController::class, 'daftarPengajuanMagang']
);

Route::middleware(['auth:sanctum', 'role:admin'])->get(
    '/admin/pengajuan-magang/{id}',
    [AdminController::class, 'showPengajuanMagang']
);

Route::middleware(['auth:sanctum', 'role:admin'])->put(
    '/admin/pengajuan-magang/{id}/review',
    [AdminController::class, 'reviewPengajuanMagang']
);
Route::middleware(['auth:sanctum', 'role:admin'])->get(
    '/admin/instansi',
    [AdminController::class, 'daftarInstansi']
);

//====================AII SECTION==============================================

    // Mahasiswa - Generate rekomendasi AI
Route::middleware(['auth:sanctum', 'role:mahasiswa'])->post(
    '/mahasiswa/rekomendasi-ai',
    [RekomendasiAiController::class, 'generate']
);