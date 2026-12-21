<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\User;
use App\Models\Dosen;
use App\Models\Mahasiswa;
use App\Models\ProgramMagang;
use App\Models\PengajuanMagangMandiri;
use App\Models\Instansi;
use Illuminate\Support\Facades\DB;
use App\Models\ScreeningMagangMandiri;
use App\Models\PengajuanMagang;
use App\Models\Screening;

class AdminController extends Controller
{
    public function createDosen(Request $request)
    {
        // Validasi data
        $validated = $request->validate([
            'nidn' => 'required|string|max:20|unique:dosen,nidn',
            'nama' => 'required|string|max:150',
            'email' => 'required|email|max:150|unique:users,email|unique:dosen,email',
            'password' => 'required|string|min:8',
        ]); 

        // Simpan akun dan profil Dosen
        DB::transaction(function () use ($validated) {

            $user = User::create([
                'name' => $validated['nama'],
                'email' => $validated['email'],
                'password' => $validated['password'],
                'role' => 'dosen',
            ]);

            Dosen::create([
                'user_id' => $user->id,
                'nidn' => $validated['nidn'],
                'nama' => $validated['nama'],
                'email' => $validated['email'],
            ]);

        });

        return response()->json([
            'message' => 'Akun Dosen berhasil dibuat!'
        ], 201);
    }
    public function daftarDosen()
    {
        $dosen = Dosen::select(
            'id_dosen',
            'nama',
            'nidn',
            'email'
        )->orderBy('nama')->get();

        return response()->json([
            'message' => 'Berhasil mengambil daftar dosen!',
            'total' => $dosen->count(),
            'data' => $dosen,
        ], 200);
    }

    public function assignDosenPembimbing(Request $request)
    {
        $validated = $request->validate([
            'id_mahasiswa' => 'required|exists:mahasiswa,id_mahasiswa',
            'id_dosen' => 'required|exists:dosen,id_dosen',
        ]);

        $mahasiswa = Mahasiswa::find($validated['id_mahasiswa']);

        $mahasiswa->id_dosen_pembimbing = $validated['id_dosen'];
        $mahasiswa->save();

        return response()->json([
            'message' => 'Dosen Pembimbing berhasil ditetapkan!',
            'data' => [
                'id_mahasiswa' => $mahasiswa->id_mahasiswa,
                'nama_mahasiswa' => $mahasiswa->nama,
                'id_dosen_pembimbing' => $mahasiswa->id_dosen_pembimbing,
            ]
        ], 200);
    }

    public function daftarMahasiswaDpa()
    {
        $mahasiswa = Mahasiswa::with([
            'dosenPembimbing:id_dosen,nama,nidn'
        ])->get([
            'id_mahasiswa',
            'nim',
            'nama',
            'email',
            'prodi',
            'angkatan',
            'id_dosen_pembimbing',
        ]);

        return response()->json([
            'message' => 'Berhasil mengambil daftar mahasiswa dan DPA!',
            'total' => $mahasiswa->count(),
            'data' => $mahasiswa,
        ], 200);
    }
    public function createProgramMagang(Request $request)
    {
        $validated = $request->validate([
            'id_instansi' => 'required|exists:instansi,id_instansi',
            'nama_program' => 'required|string|max:150',
            'deskripsi_pekerjaan' => 'nullable|string',
            'periode_mulai' => 'nullable|date',
            'periode_selesai' => 'nullable|date|after_or_equal:periode_mulai',
            'persyaratan' => 'nullable|string',
            'link_rekrutmen' => 'nullable|url|max:500',
        ]);

        $program = ProgramMagang::create([
            'id_instansi' => $validated['id_instansi'],
            'nama_program' => $validated['nama_program'],
            'deskripsi_pekerjaan' => $validated['deskripsi_pekerjaan'] ?? null,
            'periode_mulai' => $validated['periode_mulai'] ?? null,
            'periode_selesai' => $validated['periode_selesai'] ?? null,
            'persyaratan' => $validated['persyaratan'] ?? null,
            'link_rekrutmen' => $validated['link_rekrutmen'] ?? null,

            // Program dibuat langsung oleh Admin
            'status_program' => 'AKTIF',
            'sumber_program' => 'ADMIN',
            'status_pengajuan' => 'DISETUJUI',
        ]);

        return response()->json([
            'message' => 'Program Magang berhasil dibuat dan diterbitkan!',
            'data' => $program->load('instansi:id_instansi,nama_instansi'),
        ], 201);
    }
    public function daftarProgramMagang()
    {
        $program = ProgramMagang::with([
            'instansi:id_instansi,nama_instansi'
        ])
        ->orderBy('id_program', 'desc')
        ->get();

        return response()->json([
            'message' => 'Berhasil mengambil seluruh daftar program magang!',
            'total' => $program->count(),
            'data' => $program,
        ], 200);
    }
    public function reviewProgramMagang(Request $request, $id)
    {
        $validated = $request->validate([
            'status_pengajuan' => 'required|in:DISETUJUI,DITOLAK',
            'catatan_admin' => 'nullable|string',
        ]);

        $program = ProgramMagang::find($id);

        if (!$program) {
            return response()->json([
                'message' => 'Program magang tidak ditemukan!',
            ], 404);
        }

        // Hanya proposal dari Instansi yang bisa diverifikasi
        if ($program->sumber_program !== 'INSTANSI') {
            return response()->json([
                'message' => 'Program ini bukan pengajuan dari Instansi!',
            ], 422);
        }

        // Program yang sudah diperiksa tidak bisa diperiksa ulang
        if ($program->status_pengajuan !== 'MENUNGGU') {
            return response()->json([
                'message' => 'Program ini sudah pernah diperiksa!',
            ], 422);
        }

        $admin = $request->user()->adminProdi;

        if (!$admin) {
            return response()->json([
                'message' => 'Profil Admin Prodi tidak ditemukan!',
            ], 403);
        }

        $program->update([
            'status_pengajuan' => $validated['status_pengajuan'],
            'catatan_admin' => $validated['catatan_admin'] ?? null,
            'id_admin_pemeriksa' => $admin->id_admin,
        ]);

        return response()->json([
            'message' => 'Program magang berhasil diperiksa!',
            'data' => $program->load('instansi:id_instansi,nama_instansi'),
        ], 200);
    }
    public function daftarPengajuanMagangMandiri(Request $request)
    {
        $admin = $request->user()->adminProdi;

        if (!$admin) {
            return response()->json([
                'message' => 'Profil Admin Prodi tidak ditemukan!',
            ], 403);
        }

        $pengajuan = PengajuanMagangMandiri::with([
            'mahasiswa:id_mahasiswa,nim,nama,email,prodi',
            'dosen:id_dosen,nama,nidn',
            'dokumen',
            'screening.admin',
            'screening.dosen',
        ])
        ->whereIn('status', [
            'MENUNGGU_VERIFIKASI_ADMIN',
            'PERLU_REVISI_ADMIN',
        ])
        ->orderByDesc('created_at')
        ->get();

        return response()->json([
            'message' => 'Berhasil mengambil daftar pengajuan magang mandiri!',
            'total' => $pengajuan->count(),
            'data' => $pengajuan,
        ], 200);
    }

    public function showPengajuanMagangMandiri(Request $request, $id)
    {
        $admin = $request->user()->adminProdi;

        if (!$admin) {
            return response()->json([
                'message' => 'Profil Admin Prodi tidak ditemukan!',
            ], 403);
        }

        $pengajuan = PengajuanMagangMandiri::with([
            'mahasiswa',
            'dosen',
            'dokumen',
            'screening.admin',
            'screening.dosen',
        ])->find($id);

        if (!$pengajuan) {
            return response()->json([
                'message' => 'Pengajuan magang mandiri tidak ditemukan!',
            ], 404);
        }

        return response()->json([
            'message' => 'Berhasil mengambil detail pengajuan magang mandiri!',
            'data' => $pengajuan,
        ], 200);
    }
    public function reviewPengajuanMagangMandiri(Request $request, $id)
    {
        $admin = $request->user()->adminProdi;

        if (!$admin) {
            return response()->json([
                'message' => 'Profil Admin Prodi tidak ditemukan!',
            ], 403);
        }

        $validated = $request->validate([
            'hasil' => 'required|in:DISETUJUI,DITOLAK,PERLU_REVISI',
            'catatan' => 'nullable|string',
        ]);

        $pengajuan = PengajuanMagangMandiri::with('mahasiswa.dosenPembimbing')
            ->find($id);

        if (!$pengajuan) {
            return response()->json([
                'message' => 'Pengajuan magang mandiri tidak ditemukan!',
            ], 404);
        }

        if (!in_array($pengajuan->status, [
            'MENUNGGU_VERIFIKASI_ADMIN',
            'PERLU_REVISI_ADMIN',
        ])) {
            return response()->json([
                'message' => 'Pengajuan ini tidak sedang menunggu verifikasi Admin!',
            ], 422);
        }

        $hasil = $validated['hasil'];

        // Tentukan status berdasarkan hasil review Admin.
        if ($hasil === 'DISETUJUI') {
            $dosen = $pengajuan->mahasiswa->dosenPembimbing;

            if (!$dosen) {
                return response()->json([
                    'message' => 'Mahasiswa belum memiliki Dosen Pembimbing Akademik!',
                ], 422);
            }

            $pengajuan->id_dosen = $dosen->id_dosen;
            $pengajuan->status = 'MENUNGGU_SCREENING_DOSEN';
        } elseif ($hasil === 'DITOLAK') {
            $pengajuan->status = 'DITOLAK_ADMIN';
        } else {
            $pengajuan->status = 'PERLU_REVISI_ADMIN';
        }

        DB::transaction(function () use ($pengajuan, $admin, $validated, $hasil) {
            $pengajuan->save();

            ScreeningMagangMandiri::create([
                'id_pengajuan_mandiri' => $pengajuan->id_pengajuan_mandiri,
                'id_admin' => $admin->id_admin,
                'id_dosen' => null,
                'tahap' => 'ADMIN',
                'hasil' => $hasil,
                'catatan' => $validated['catatan'] ?? null,
                'tanggal_screening' => now(),
            ]);
        });

        return response()->json([
            'message' => 'Review pengajuan magang mandiri berhasil disimpan!',
            'data' => $pengajuan->load([
                'mahasiswa',
                'dosen',
                'dokumen',
                'screening.admin',
                'screening.dosen',
            ]),
        ], 200);
    }

        // ========================================
    // ADMIN - DAFTAR PENGAJUAN MAGANG REGULER
    // ========================================
    public function daftarPengajuanMagang(Request $request)
    {
        $admin = $request->user()->adminProdi;

        if (!$admin) {
            return response()->json([
                'message' => 'Profil Admin Prodi tidak ditemukan!',
            ], 403);
        }

        $pengajuan = PengajuanMagang::with([
            'mahasiswa:id_mahasiswa,nim,nama,email,prodi,angkatan',
            'dosen:id_dosen,nama,nidn',
            'program:id_program,nama_program,id_instansi,periode_mulai,periode_selesai',
            'program.instansi:id_instansi,nama_instansi',
            'dokumenPengajuans',
            'screenings.adminProdi',
            'screenings.dosen',
        ])
            ->where('status', 'MENUNGGU_SCREENING')
            ->whereDoesntHave('screenings', function ($query) {
                $query->whereNotNull('id_admin');
            })
            ->orderByDesc('tanggal_pengajuan')
            ->get();

        return response()->json([
            'message' => 'Berhasil mengambil daftar pengajuan magang reguler!',
            'total' => $pengajuan->count(),
            'data' => $pengajuan,
        ], 200);
    }


    // ========================================
    // ADMIN - DETAIL PENGAJUAN MAGANG REGULER
    // ========================================
    public function showPengajuanMagang(Request $request, $id)
    {
        $admin = $request->user()->adminProdi;

        if (!$admin) {
            return response()->json([
                'message' => 'Profil Admin Prodi tidak ditemukan!',
            ], 403);
        }

        $pengajuan = PengajuanMagang::with([
            'mahasiswa',
            'dosen',
            'program.instansi',
            'program.dokumenPersyaratans',
            'dokumenPengajuans.dokumenPersyaratan',
            'screenings.adminProdi',
            'screenings.dosen',
        ])->find($id);

        if (!$pengajuan) {
            return response()->json([
                'message' => 'Pengajuan magang reguler tidak ditemukan!',
            ], 404);
        }

        return response()->json([
            'message' => 'Berhasil mengambil detail pengajuan magang reguler!',
            'data' => $pengajuan,
        ], 200);
    }


    // ========================================
    // ADMIN - REVIEW PENGAJUAN MAGANG REGULER
    // ========================================
    public function reviewPengajuanMagang(Request $request, $id)
    {
        $admin = $request->user()->adminProdi;

        if (!$admin) {
            return response()->json([
                'message' => 'Profil Admin Prodi tidak ditemukan!',
            ], 403);
        }

        $validated = $request->validate([
            'hasil' => 'required|in:DISETUJUI,DITOLAK',
            'catatan' => 'required_if:hasil,DITOLAK|nullable|string|max:1000',
        ], [
            'hasil.required' => 'Hasil review wajib dipilih.',
            'hasil.in' => 'Hasil review tidak valid.',
            'catatan.required_if' => 'Catatan wajib diisi jika pengajuan ditolak.',
        ]);

        $pengajuan = DB::transaction(function () use (
            $id,
            $admin,
            $validated
        ) {
            $pengajuan = PengajuanMagang::where('id_pengajuan', $id)
                ->lockForUpdate()
                ->first();

            if (!$pengajuan) {
                return 'NOT_FOUND';
            }

            if ($pengajuan->status !== 'MENUNGGU_SCREENING') {
                return 'INVALID_STATUS';
            }

            // Pastikan pengajuan belum pernah diperiksa Admin.
            $sudahDireview = Screening::where(
                'id_pengajuan',
                $pengajuan->id_pengajuan
            )
                ->whereNotNull('id_admin')
                ->exists();

            if ($sudahDireview) {
                return 'ALREADY_REVIEWED';
            }

            // Catat hasil pemeriksaan Admin.
            Screening::create([
                'id_pengajuan' => $pengajuan->id_pengajuan,
                'id_dosen' => null,
                'id_admin' => $admin->id_admin,
                'tanggal_screening' => now()->toDateString(),
                'hasil' => $validated['hasil'],
                'catatan' => $validated['catatan'] ?? null,
            ]);

            // Jika disetujui, pengajuan tetap menunggu screening Dosen.
            // Jika ditolak, pengajuan berhenti di tahap Admin.
            if ($validated['hasil'] === 'DITOLAK') {
                $pengajuan->update([
                    'status' => 'DITOLAK_ADMIN',
                ]);
            }

            return $pengajuan->fresh([
                'mahasiswa',
                'dosen',
                'program.instansi',
                'dokumenPengajuans',
                'screenings.adminProdi',
                'screenings.dosen',
            ]);
        });

        if ($pengajuan === 'NOT_FOUND') {
            return response()->json([
                'message' => 'Pengajuan magang tidak ditemukan!',
            ], 404);
        }

        if ($pengajuan === 'INVALID_STATUS') {
            return response()->json([
                'message' => 'Pengajuan ini tidak sedang menunggu pemeriksaan Admin!',
            ], 422);
        }

        if ($pengajuan === 'ALREADY_REVIEWED') {
            return response()->json([
                'message' => 'Pengajuan ini sudah pernah diperiksa Admin!',
            ], 422);
        }

        return response()->json([
            'message' => 'Review pengajuan magang reguler berhasil disimpan!',
            'data' => $pengajuan,
        ], 200);
    }

    public function daftarInstansi()
    {
        $instansi = Instansi::select(
            'id_instansi',
            'nama_instansi'
        )->orderBy('nama_instansi')->get();

        return response()->json([
            'message' => 'Berhasil mengambil daftar instansi!',
            'total' => $instansi->count(),
            'data' => $instansi,
        ], 200);
    }

}   