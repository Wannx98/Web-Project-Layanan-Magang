
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  api,
  getAuthToken,
  removeAuthToken,
} from "../../../../lib/api";

interface DokumenPengajuan {
  id_dokumen: number;
  id_pengajuan: number;
  nama_dokumen: string;
  jenis_dokumen: string | null;
  url_file: string;
  tanggal_upload: string;
  status_verifikasi: string;
  catatan_verifikasi: string | null;
}

interface PengajuanMagang {
  id_pengajuan: number;
  id_mahasiswa: number;
  id_program: number;
  id_dosen: number | null;

  dosen: {
  id_dosen: number;
  nama: string;
  } | null;

  tanggal_pengajuan: string;
  status: string;
  catatan_mahasiswa: string | null;

  program: {
    id_program: number;
    nama_program: string;
    deskripsi_pekerjaan?: string;
    periode_mulai?: string;
    periode_selesai?: string;
    instansi?: {
      id_instansi: number;
      nama_instansi: string;
    } | null;
  } | null;

  dokumen_pengajuans: DokumenPengajuan[];
}

interface PengajuanResponse {
  success: boolean;
  total: number;
  data: PengajuanMagang[];
}

interface ProfileResponse {
  message: string;
  data: {
    nama: string;
  };
}

const STATUS_LABEL: Record<string, string> = {
  MENUNGGU_SCREENING: "Menunggu Screening",
  DISETUJUI: "Disetujui",
  DITERIMA: "Diterima",
  DITOLAK: "Ditolak",
  PERBAIKAN: "Perlu Perbaikan",
  BERJALAN: "Magang Berjalan",
};

const STATUS_STYLE: Record<string, string> = {
  MENUNGGU_SCREENING:
    "bg-amber-50 text-amber-700 border-amber-200",
  DISETUJUI:
    "bg-green-50 text-green-700 border-green-200",
  DITERIMA:
    "bg-green-50 text-green-700 border-green-200",
  DITOLAK:
    "bg-red-50 text-red-700 border-red-200",
  PERBAIKAN:
    "bg-orange-50 text-orange-700 border-orange-200",
  BERJALAN:
    "bg-blue-50 text-blue-700 border-blue-200",
};

export default function DetailPengajuanMagangPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;

  const [pengajuan, setPengajuan] =
    useState<PengajuanMagang | null>(null);

  const [namaMahasiswa, setNamaMahasiswa] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadData() {
      if (!getAuthToken()) {
        router.replace("/login");
        return;
      }

      try {
        const [pengajuanResult, profileResult] = await Promise.all([
          api.get<PengajuanResponse>(
            "/mahasiswa/pengajuan-magang"
          ),
          api.get<ProfileResponse>("/mahasiswa/profile"),
        ]);

        const dataPengajuan = pengajuanResult.data.find(
          (item) => String(item.id_pengajuan) === id
        );

        if (!dataPengajuan) {
          setError("Data pengajuan tidak ditemukan.");
          return;
        }

        setPengajuan(dataPengajuan);
        setNamaMahasiswa(profileResult.data.nama);
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Gagal mengambil detail pengajuan.";

        if (
          message.toLowerCase().includes("unauthenticated") ||
          message.toLowerCase().includes("unauthorized")
        ) {
          removeAuthToken();
          router.replace("/login");
          return;
        }

        setError(message);
      } finally {
        setLoading(false);
      }
    }

    if (id) loadData();
  }, [id, router]);

  async function handleLogout() {
    try {
      await api.post("/logout");
    } catch {
      // Token tetap dihapus jika request gagal.
    } finally {
      removeAuthToken();
      router.replace("/login");
    }
  }

  function formatDate(date?: string | null) {
    if (!date) return "-";

    return new Date(`${date}T00:00:00`).toLocaleDateString(
      "id-ID",
      {
        day: "numeric",
        month: "long",
        year: "numeric",
      }
    );
  }

  function getDocumentUrl(path: string) {
    if (path.startsWith("http://") || path.startsWith("https://")) {
      return path;
    }

    const baseUrl = (
      process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api"
    ).replace(/\/api\/?$/, "");

    return `${baseUrl}/storage/${path.replace(/^\/+/, "")}`;
  }

  function getVerificationStyle(status: string) {
    switch (status) {
      case "DISETUJUI":
      case "VALID":
        return "bg-green-50 text-green-700 border-green-200";

      case "DITOLAK":
      case "TIDAK_VALID":
        return "bg-red-50 text-red-700 border-red-200";

      default:
        return "bg-amber-50 text-amber-700 border-amber-200";
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f3f6fb]">
        <p className="text-sm text-slate-500">
          Memuat detail pengajuan...
        </p>
      </main>
    );
  }

  if (error || !pengajuan) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f3f6fb] p-5">
        <div className="w-full max-w-md rounded-xl border border-[#e5eaf1] bg-white p-8 text-center">
          <div className="text-3xl text-slate-300">▤</div>

          <h2 className="mt-3 text-base font-bold text-slate-800">
            Pengajuan Tidak Ditemukan
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            {error || "Data pengajuan tidak tersedia."}
          </p>

          <button
            onClick={() =>
              router.push("/mahasiswa/pengajuan-magang")
            }
            className="mt-5 rounded-lg bg-[#0f6fd1] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#0b5cb0]"
          >
            Kembali ke Pengajuan
          </button>
        </div>
      </main>
    );
  }

  const status = pengajuan.status;
  const dokumenList = pengajuan.dokumen_pengajuans || [];

  return (
    <div className="min-h-screen bg-[#f3f6fb] font-sans text-[#1e293b]">
      {/* HEADER */}
      <header className="sticky top-0 z-30 flex h-[64px] items-center justify-between border-b border-[#e5eaf1] bg-white px-5 md:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0f6fd1] text-sm font-bold text-white">
            S
          </div>

          <div>
            <h1 className="text-[15px] font-bold tracking-wide text-[#0b477f]">
              SIMAGANG
            </h1>
            <p className="text-[10px] text-slate-500">
              Sistem Informasi Layanan Magang
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <p className="text-xs font-semibold text-slate-800">
              {namaMahasiswa}
            </p>
            <p className="text-[11px] text-slate-500">Mahasiswa</p>
          </div>

          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#e6f1fe] text-sm font-bold text-[#0b5cb0]">
            {namaMahasiswa.charAt(0).toUpperCase() || "M"}
          </div>

          <button
            onClick={handleLogout}
            className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50"
          >
            Keluar
          </button>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1600px]">
        {/* SIDEBAR */}
        <aside className="sticky top-[64px] hidden h-[calc(100vh-64px)] w-[245px] shrink-0 overflow-y-auto border-r border-[#e5eaf1] bg-white px-4 py-6 lg:block">
          <p className="mb-2 px-2 text-[10px] font-bold tracking-wider text-[#5b6b7e]">
            HALAMAN
          </p>

          <nav className="space-y-1">
            <a
              href="/mahasiswa/dashboard"
              className="flex items-center gap-3 rounded-md px-3 py-2.5 text-xs text-slate-700 transition hover:bg-slate-50"
            >
              <span>▦</span> Dashboard
            </a>
          </nav>

          <p className="mb-2 mt-7 px-2 text-[10px] font-bold tracking-wider text-[#5b6b7e]">
            JENIS LAYANAN
          </p>

          <nav className="space-y-1">
            <a
              href="/mahasiswa/program-magang"
              className="flex items-center gap-3 rounded-md px-3 py-2.5 text-xs text-slate-700 transition hover:bg-slate-50"
            >
              <span>▣</span> Program Magang
            </a>

            <a
              href="/mahasiswa/pengajuan-magang"
              className="flex items-center gap-3 rounded-md bg-[#e6f1fe] px-3 py-2.5 text-xs font-semibold text-[#0b5cb0]"
            >
              <span>▤</span> Pengajuan Magang
            </a>

            <a
              href="/mahasiswa/rekomendasi-ai"
              className="flex items-center gap-3 rounded-md px-3 py-2.5 text-xs text-slate-700 transition hover:bg-slate-50"
            >
              <span>✧</span> Rekomendasi Mata Kuliah
            </a>

            <a
              href="/mahasiswa/dashboard#konversi"
              className="flex items-center gap-3 rounded-md px-3 py-2.5 text-xs text-slate-700 transition hover:bg-slate-50"
            >
              <span>▧</span> Konversi SKS
            </a>
          </nav>

          <p className="mb-2 mt-7 px-2 text-[10px] font-bold tracking-wider text-[#5b6b7e]">
            AKUN
          </p>

          <nav>
            <a
              href="/mahasiswa/dashboard#profil"
              className="flex items-center gap-3 rounded-md px-3 py-2.5 text-xs text-slate-700 transition hover:bg-slate-50"
            >
              <span>◉</span> Profil Mahasiswa
            </a>
          </nav>

          <div className="mt-10 rounded-lg border border-[#e5eaf1] bg-[#f8fafc] p-3">
            <p className="text-[11px] font-semibold text-slate-700">
              Pusat Layanan Magang
            </p>
            <p className="mt-1 text-[10px] leading-5 text-slate-500">
              Kelola pengajuan dan pantau proses magang melalui SIMAGANG.
            </p>
          </div>
        </aside>

        {/* MAIN CONTENT */}
        <main className="min-w-0 flex-1 p-4 md:p-7">
          <div className="mx-auto flex max-w-[1200px] flex-col gap-6">
            {/* JUDUL */}
            <section>
              <button
                onClick={() =>
                  router.push("/mahasiswa/pengajuan-magang")
                }
                className="mb-3 text-xs text-[#0b5cb0] hover:underline"
              >
                ← Kembali ke Daftar Pengajuan
              </button>

              <p className="text-[11px] text-slate-500">
                Layanan Mahasiswa / Pengajuan Magang / Detail
              </p>

              <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-[#0f172a] md:text-2xl">
                    Detail Pengajuan Magang
                  </h2>

                  <p className="mt-2 text-xs text-[#5b6b7e]">
                    Informasi lengkap pengajuan #{pengajuan.id_pengajuan}.
                  </p>
                </div>

                <span
                  className={`rounded-full border px-3 py-2 text-xs font-semibold ${
                    STATUS_STYLE[status] ||
                    "border-slate-200 bg-slate-50 text-slate-600"
                  }`}
                >
                  {STATUS_LABEL[status] || status.replaceAll("_", " ")}
                </span>
              </div>
            </section>

            {/* INFORMASI PENGAJUAN */}
            <section className="rounded-[10px] border border-[#e5eaf1] bg-white p-5 shadow-sm">
              <div className="mb-5 flex items-center gap-2">
                <span className="h-4 w-[3px] rounded bg-[#0f6fd1]" />
                <h3 className="text-sm font-bold text-slate-900">
                  Informasi Pengajuan
                </h3>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <p className="text-[10px] text-slate-400">
                    Nomor Pengajuan
                  </p>
                  <p className="mt-1 text-sm font-semibold text-slate-800">
                    #{pengajuan.id_pengajuan}
                  </p>
                </div>

                <div>
                  <p className="text-[10px] text-slate-400">
                    Tanggal Pengajuan
                  </p>
                  <p className="mt-1 text-sm font-semibold text-slate-800">
                    {formatDate(pengajuan.tanggal_pengajuan)}
                  </p>
                </div>

                <div>
                  <p className="text-[10px] text-slate-400">
                    Status Pengajuan
                  </p>
                  <p className="mt-1 text-sm font-semibold text-slate-800">
                    {STATUS_LABEL[status] || status.replaceAll("_", " ")}
                  </p>
                </div>

                <div>
                  <p className="text-[10px] text-slate-400">
                    Dosen Pembimbing
                  </p>
                  <p className="mt-1 text-sm font-semibold text-slate-800">
                    {pengajuan.dosen?.nama || "Belum ditentukan"}
                  </p>
                </div>
              </div>
            </section>

            {/* INFORMASI PROGRAM */}
            <section className="rounded-[10px] border border-[#e5eaf1] bg-white p-5 shadow-sm">
              <div className="mb-5 flex items-center gap-2">
                <span className="h-4 w-[3px] rounded bg-[#0f6fd1]" />
                <h3 className="text-sm font-bold text-slate-900">
                  Informasi Program Magang
                </h3>
              </div>

              {pengajuan.program ? (
                <>
                  <h4 className="text-base font-bold text-slate-900">
                    {pengajuan.program.nama_program}
                  </h4>

                  <p className="mt-1 text-xs font-medium text-[#0b5cb0]">
                    {pengajuan.program.instansi?.nama_instansi ||
                      "Instansi tidak tersedia"}
                  </p>

                  {pengajuan.program.deskripsi_pekerjaan && (
                    <div className="mt-4">
                      <p className="text-[10px] font-semibold text-slate-500">
                        Deskripsi Pekerjaan
                      </p>
                      <p className="mt-1 whitespace-pre-line text-xs leading-6 text-slate-600">
                        {pengajuan.program.deskripsi_pekerjaan}
                      </p>
                    </div>
                  )}

                  <div className="mt-4 grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
                    <div>
                      <p className="text-[10px] text-slate-400">
                        Periode Mulai
                      </p>
                      <p className="mt-1 text-xs font-semibold text-slate-700">
                        {formatDate(
                          pengajuan.program.periode_mulai
                        )}
                      </p>
                    </div>

                    <div>
                      <p className="text-[10px] text-slate-400">
                        Periode Selesai
                      </p>
                      <p className="mt-1 text-xs font-semibold text-slate-700">
                        {formatDate(
                          pengajuan.program.periode_selesai
                        )}
                      </p>
                    </div>
                  </div>
                </>
              ) : (
                <p className="text-xs text-slate-500">
                  Informasi program tidak tersedia.
                </p>
              )}
            </section>

            {/* CATATAN MAHASISWA */}
            <section className="rounded-[10px] border border-[#e5eaf1] bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center gap-2">
                <span className="h-4 w-[3px] rounded bg-[#0f6fd1]" />
                <h3 className="text-sm font-bold text-slate-900">
                  Catatan Mahasiswa
                </h3>
              </div>

              <div className="rounded-lg bg-[#f8fafc] p-4">
                <p className="whitespace-pre-line text-xs leading-6 text-slate-700">
                  {pengajuan.catatan_mahasiswa ||
                    "Tidak ada catatan pengajuan."}
                </p>
              </div>
            </section>

            {/* DOKUMEN */}
            <section className="rounded-[10px] border border-[#e5eaf1] bg-white p-5 shadow-sm">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="h-4 w-[3px] rounded bg-[#0f6fd1]" />
                  <h3 className="text-sm font-bold text-slate-900">
                    Dokumen Pendukung
                  </h3>
                </div>

                <span className="rounded-full bg-[#e6f1fe] px-3 py-1.5 text-[10px] font-semibold text-[#0b5cb0]">
                  {dokumenList.length} Dokumen
                </span>
              </div>

              {dokumenList.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-7 text-center">
                  <p className="text-2xl text-slate-300">▤</p>
                  <p className="mt-2 text-xs font-semibold text-slate-700">
                    Belum Ada Dokumen
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Belum ada dokumen pendukung yang tercatat.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {dokumenList.map((dokumen) => (
                    <div
                      key={dokumen.id_dokumen}
                      className="flex flex-col gap-4 rounded-lg border border-[#e5eaf1] p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-red-50 text-xs font-bold text-red-600">
                          PDF
                        </div>

                        <div className="min-w-0">
                          <p className="break-all text-xs font-semibold text-slate-800">
                            {dokumen.nama_dokumen}
                          </p>

                          <p className="mt-1 text-[10px] text-slate-500">
                            {dokumen.jenis_dokumen ||
                              "Dokumen Lainnya"}
                          </p>

                          <p className="mt-1 text-[10px] text-slate-400">
                            Diunggah: {formatDate(dokumen.tanggal_upload)}
                          </p>

                          <span
                            className={`mt-2 inline-block rounded-full border px-2.5 py-1 text-[10px] font-semibold ${getVerificationStyle(
                              dokumen.status_verifikasi
                            )}`}
                          >
                            {dokumen.status_verifikasi.replaceAll(
                              "_",
                              " "
                            )}
                          </span>

                          {dokumen.catatan_verifikasi && (
                            <p className="mt-2 text-[11px] text-slate-600">
                              Catatan verifikasi:{" "}
                              {dokumen.catatan_verifikasi}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex shrink-0 gap-2">
                        <a
                          href={getDocumentUrl(dokumen.url_file)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-lg border border-[#0f6fd1] px-3 py-2 text-[11px] font-semibold text-[#0f6fd1] transition hover:bg-blue-50"
                        >
                          Lihat PDF
                        </a>

                        <a
                          href={getDocumentUrl(dokumen.url_file)}
                          download={dokumen.nama_dokumen}
                          className="rounded-lg bg-[#0f6fd1] px-3 py-2 text-[11px] font-semibold text-white transition hover:bg-[#0b5cb0]"
                        >
                          Unduh
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* INFORMASI */}
            <section className="rounded-[10px] border border-[#e5eaf1] bg-white p-5 shadow-sm">
              <h3 className="text-sm font-bold text-slate-900">
                Informasi
              </h3>

              <p className="mt-2 text-xs leading-6 text-slate-500">
                Status verifikasi dokumen dan status pengajuan dapat
                diperbarui oleh pihak terkait. Silakan periksa halaman
                ini secara berkala untuk mengetahui perkembangan
                pengajuan magang Anda.
              </p>
            </section>

            <footer className="border-t border-[#e5eaf1] py-5 text-center text-[10px] text-slate-500">
              SIMAGANG — Sistem Informasi Layanan Magang
            </footer>
          </div>
        </main>
      </div>
    </div>
  );
}
