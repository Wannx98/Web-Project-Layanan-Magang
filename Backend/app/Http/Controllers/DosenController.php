<?php

namespace App\Http\Controllers;

use App\Models\MataKuliah;
use App\Models\Cpmk;
use App\Models\PengajuanMagang;
use App\Models\Screening;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Validation\Rule;
use Illuminate\Support\Facades\DB;
use App\Models\PengajuanMagangMandiri;
use App\Models\ScreeningMagangMandiri;

class DosenController extends Controller
{
    public function profile(Request $request)
    {
        $user = $request->user();
        $dosen = $user->dosen;

        if (!$dosen) {
            return response()->json([
                'message' => 'Profil Dosen tidak ditemukan!'
            ], 404);
        }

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

        $mahasiswa = $dosen->mahasiswaBimbingan()->get([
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

    /**
     * Dosen melihat seluruh pengajuan magang mahasiswa bimbingannya.
     */
    public function daftarPengajuanMagang(Request $request)
    {
        $dosen = $request->user()->dosen;

        if (!$dosen) {
            return response()->json([
                'message' => 'Profil Dosen tidak ditemukan.'
            ], 404);
        }

        $pengajuan = PengajuanMagang::with([
            'mahasiswa:id_mahasiswa,nim,nama,email,prodi,angkatan',
            'program:id_program,nama_program,id_instansi,periode_mulai,periode_selesai',
            'program.instansi:id_instansi,nama_instansi',
            'dokumenPengajuans',
            'screenings' => function ($query) {
                $query->orderByDesc('tanggal_screening')
                    ->orderByDesc('id_screening');
            },
        ])
            ->where('id_dosen', $dosen->id_dosen)
            ->orderByDesc('tanggal_pengajuan')
            ->get();

        return response()->json([
            'message' => 'Daftar seluruh pengajuan magang berhasil diambil.',
            'total' => $pengajuan->count(),
            'data' => $pengajuan,
        ]);
    }

    public function daftarPengajuanMagangMandiri(Request $request)
    {
        $dosen = $request->user()->dosen;

        if (!$dosen) {
            return response()->json([
                'message' => 'Profil Dosen tidak ditemukan!',
            ], 404);
        }

        $pengajuan = PengajuanMagangMandiri::with([
            'mahasiswa',
            'dosen',
            'dokumen',
            'screening.admin',
            'screening.dosen',
        ])
            ->where('id_dosen', $dosen->id_dosen)
            ->orderByDesc('created_at')
            ->get();

        return response()->json([
            'message' => 'Daftar seluruh pengajuan magang mandiri berhasil diambil.',
            'total' => $pengajuan->count(),
            'data' => $pengajuan,
        ], 200);
    }
    /**
     * Dosen menyetujui, menolak, atau meminta perbaikan pengajuan magang.
     */
    public function screeningPengajuanMagang(Request $request, $id)
    {
        $dosen = $request->user()->dosen;

        if (!$dosen) {
            return response()->json([
                'message' => 'Profil Dosen tidak ditemukan.'
            ], 404);
        }

        $validated = $request->validate([
            'hasil' => 'required|in:DISETUJUI,DITOLAK,PERLU_PERBAIKAN',
            'catatan' => 'required_if:hasil,PERLU_PERBAIKAN,DITOLAK|nullable|string|max:1000',
        ], [
            'hasil.required' => 'Hasil screening wajib dipilih.',
            'hasil.in' => 'Hasil screening tidak valid.',
            'catatan.required_if' => 'Catatan wajib diisi jika menolak atau meminta perbaikan.',
        ]);

        $pengajuan = DB::transaction(function () use (
            $id,
            $dosen,
            $validated
        ) {
            $pengajuan = PengajuanMagang::where('id_pengajuan', $id)
                ->where('id_dosen', $dosen->id_dosen)
                ->lockForUpdate()
                ->first();

            if (!$pengajuan || $pengajuan->status !== 'MENUNGGU_SCREENING') {
                return null;
            }

            Screening::create([
                'id_pengajuan' => $pengajuan->id_pengajuan,
                'id_dosen' => $dosen->id_dosen,
                'id_admin' => null,
                'tanggal_screening' => now()->toDateString(),
                'hasil' => $validated['hasil'],
                'catatan' => $validated['catatan'] ?? null,
            ]);

            $statusBaru = match ($validated['hasil']) {
                'DISETUJUI' => 'DISETUJUI_DOSEN',
                'DITOLAK' => 'DITOLAK_DOSEN',
                'PERLU_PERBAIKAN' => 'PERLU_PERBAIKAN_DOSEN',
            };

            $pengajuan->update([
                'status' => $statusBaru,
            ]);

            return $pengajuan->fresh();
        });

        if (!$pengajuan) {
            return response()->json([
                'message' => 'Pengajuan tidak ditemukan, bukan mahasiswa bimbingan Anda, atau sudah diproses.'
            ], 404);
        }

        return response()->json([
            'message' => 'Screening pengajuan magang berhasil disimpan.',
            'data' => $pengajuan,
        ]);
    }
        /**
     * Dosen melakukan screening pengajuan magang mandiri.
     */
    public function screeningPengajuanMagangMandiri(Request $request, $id)
    {
        $dosen = $request->user()->dosen;

        if (!$dosen) {
            return response()->json([
                'message' => 'Profil Dosen tidak ditemukan.',
            ], 404);
        }

        $validated = $request->validate([
            'hasil' => 'required|in:DISETUJUI,DITOLAK,PERLU_REVISI',
            'catatan' => 'required_if:hasil,DITOLAK,PERLU_REVISI|nullable|string|max:1000',
        ], [
            'hasil.required' => 'Hasil screening wajib dipilih.',
            'hasil.in' => 'Hasil screening tidak valid.',
            'catatan.required_if' => 'Catatan wajib diisi jika menolak atau meminta revisi.',
        ]);

        $pengajuan = DB::transaction(function () use (
            $id,
            $dosen,
            $validated
        ) {
            $pengajuan = PengajuanMagangMandiri::where(
                'id_pengajuan_mandiri',
                $id
            )
                ->where('id_dosen', $dosen->id_dosen)
                ->lockForUpdate()
                ->first();

            if (!$pengajuan || !in_array($pengajuan->status, [
                'MENUNGGU_SCREENING_DOSEN',
                'PERLU_REVISI_DOSEN',
            ])) {
                return null;
            }

            ScreeningMagangMandiri::create([
                'id_pengajuan_mandiri' => $pengajuan->id_pengajuan_mandiri,
                'id_admin' => null,
                'id_dosen' => $dosen->id_dosen,
                'tahap' => 'DOSEN',
                'hasil' => $validated['hasil'],
                'catatan' => $validated['catatan'] ?? null,
                'tanggal_screening' => now(),
            ]);

            $statusBaru = match ($validated['hasil']) {
                'DISETUJUI' => 'DISETUJUI_DOSEN',
                'DITOLAK' => 'DITOLAK_DOSEN',
                'PERLU_REVISI' => 'PERLU_REVISI_DOSEN',
            };

            $pengajuan->update([
                'status' => $statusBaru,
            ]);

            return $pengajuan->fresh();
        });

        if (!$pengajuan) {
            return response()->json([
                'message' => 'Pengajuan tidak ditemukan, bukan wewenang Anda, atau sudah diproses.',
            ], 404);
        }

        return response()->json([
            'message' => 'Screening pengajuan magang mandiri berhasil disimpan.',
            'data' => $pengajuan->load([
                'mahasiswa',
                'dosen',
                'dokumen',
                'screening.admin',
                'screening.dosen',
            ]),
        ], 200);
    }

    /**
     * Menampilkan daftar mata kuliah yang sudah terverifikasi.
     */
    public function daftarMataKuliah(): JsonResponse
    {
        $mataKuliah = MataKuliah::withCount('cpmks')
            ->where('status_data', 'TERVERIFIKASI')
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
     * Menampilkan seluruh CPMK yang pernah diajukan dosen login.
     */
    public function daftarCpmkSaya(Request $request): JsonResponse
    {
        $dosen = $request->user()->dosen;

        if (!$dosen) {
            return response()->json([
                'message' => 'Profil dosen tidak ditemukan.',
            ], 404);
        }

        $cpmk = Cpmk::with([
            'mataKuliah',
            'adminPemeriksa',
        ])
            ->where('id_dosen_pengaju', $dosen->id_dosen)
            ->orderByDesc('id_cpmk')
            ->get();

        return response()->json([
            'message' => 'Daftar CPMK berhasil diambil.',
            'total' => $cpmk->count(),
            'data' => $cpmk,
        ]);
    }
}