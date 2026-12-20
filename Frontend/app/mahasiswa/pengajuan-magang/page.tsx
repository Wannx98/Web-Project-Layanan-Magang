
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  api,
  getAuthToken,
  removeAuthToken,
} from "../../../lib/api";

interface PengajuanMagang {
  id_pengajuan: number;
  id_mahasiswa: number;
  id_program: number;
  id_dosen: number | null;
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

export default function PengajuanMagangPage() {
  const router = useRouter();

  const [pengajuanList, setPengajuanList] = useState<PengajuanMagang[]>([]);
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
          api.get<PengajuanResponse>("/mahasiswa/pengajuan-magang"),
          api.get<ProfileResponse>("/mahasiswa/profile"),
        ]);

        setPengajuanList(pengajuanResult.data);
        setNamaMahasiswa(profileResult.data.nama);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Gagal mengambil data.";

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

    loadData();
  }, [router]);

  async function handleLogout() {
    try {
      await api.post("/logout");
    } catch {
      // Token tetap dihapus jika request logout gagal.
    } finally {
      removeAuthToken();
      router.replace("/login");
    }
  }

  function formatDate(date: string) {
    return new Date(`${date}T00:00:00`).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  }

  const statusLabel: Record<string, string> = {
    MENUNGGU_SCREENING: "Menunggu Screening",
    DISETUJUI: "Disetujui",
    DITERIMA: "Diterima",
    DITOLAK: "Ditolak",
    PERBAIKAN: "Perlu Perbaikan",
    BERJALAN: "Magang Berjalan",
  };

  const statusStyle: Record<string, string> = {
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

  const menunggu = pengajuanList.filter(
    (item) => item.status === "MENUNGGU_SCREENING"
  ).length;

  const diterima = pengajuanList.filter((item) =>
    ["DISETUJUI", "DITERIMA"].includes(item.status)
  ).length;

  const ditolak = pengajuanList.filter((item) =>
    ["DITOLAK", "PERBAIKAN"].includes(item.status)
  ).length;

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f3f6fb]">
        <p className="text-sm text-slate-500">
          Memuat pengajuan magang...
        </p>
      </main>
    );
  }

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
            {/* PAGE TITLE */}
            <section>
              <button
                onClick={() => router.push("/mahasiswa/dashboard")}
                className="mb-3 text-xs text-[#0b5cb0] hover:underline"
              >
                ← Kembali ke Dashboard
              </button>

              <p className="text-[11px] text-slate-500">
                Layanan Mahasiswa / Pengajuan Magang
              </p>

              <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold text-[#0f172a] md:text-2xl">
                    Pengajuan Magang Saya
                  </h2>
                  <p className="mt-2 max-w-2xl text-xs leading-6 text-[#5b6b7e]">
                    Lihat seluruh pengajuan program magang Anda dan pantau
                    perkembangan status permohonan.
                  </p>
                </div>

                <button
                  onClick={() => router.push("/mahasiswa/program-magang")}
                  className="rounded-lg bg-[#0f6fd1] px-4 py-3 text-xs font-semibold text-white shadow-sm transition hover:bg-[#0b5cb0]"
                >
                  + Ajukan Magang Baru
                </button>
              </div>
            </section>

            {/* STATISTICS */}
            <section>
              <div className="mb-3 flex items-center gap-2">
                <span className="h-4 w-[3px] rounded bg-[#0f6fd1]" />
                <h3 className="text-sm font-bold text-slate-900">
                  Ringkasan Pengajuan
                </h3>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-[10px] bg-[#17708f] p-4 text-white">
                  <p className="text-xs">Total Pengajuan</p>
                  <p className="mt-2 text-2xl font-bold">
                    {pengajuanList.length}
                  </p>
                  <p className="mt-1 text-[10px] text-white/75">
                    Seluruh pengajuan Anda
                  </p>
                </div>

                <div className="rounded-[10px] bg-[#2f6fb5] p-4 text-white">
                  <p className="text-xs">Menunggu Screening</p>
                  <p className="mt-2 text-2xl font-bold">{menunggu}</p>
                  <p className="mt-1 text-[10px] text-white/75">
                    Menunggu pemeriksaan
                  </p>
                </div>

                <div className="rounded-[10px] bg-[#257d52] p-4 text-white">
                  <p className="text-xs">Disetujui / Diterima</p>
                  <p className="mt-2 text-2xl font-bold">{diterima}</p>
                  <p className="mt-1 text-[10px] text-white/75">
                    Pengajuan diterima
                  </p>
                </div>

                <div className="rounded-[10px] bg-[#c0403c] p-4 text-white">
                  <p className="text-xs">Perbaikan / Ditolak</p>
                  <p className="mt-2 text-2xl font-bold">{ditolak}</p>
                  <p className="mt-1 text-[10px] text-white/75">
                    Memerlukan tindak lanjut
                  </p>
                </div>
              </div>
            </section>

            {/* APPLICATION LIST */}
            <section className="rounded-[10px] border border-[#e5eaf1] bg-white p-5 shadow-sm">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Daftar Pengajuan Magang
                  </h3>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Data pengajuan yang tercatat pada akun Anda.
                  </p>
                </div>

                <span className="rounded-full bg-[#e6f1fe] px-3 py-1.5 text-[10px] font-semibold text-[#0b5cb0]">
                  {pengajuanList.length} Pengajuan
                </span>
              </div>

              {error ? (
                <div className="rounded-lg border border-red-200 bg-red-50 p-5 text-center">
                  <p className="text-xs text-red-600">{error}</p>
                  <button
                    onClick={() => window.location.reload()}
                    className="mt-3 text-xs font-semibold text-red-700 hover:underline"
                  >
                    Coba Lagi
                  </button>
                </div>
              ) : pengajuanList.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
                  <div className="text-3xl text-slate-300">▤</div>
                  <h4 className="mt-3 text-sm font-bold text-slate-700">
                    Belum Ada Pengajuan Magang
                  </h4>
                  <p className="mx-auto mt-2 max-w-md text-xs leading-5 text-slate-500">
                    Anda belum mengirim pengajuan program magang. Silakan
                    cari program yang tersedia dan kirim pengajuan Anda.
                  </p>
                  <button
                    onClick={() => router.push("/mahasiswa/program-magang")}
                    className="mt-5 rounded-lg bg-[#0f6fd1] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#0b5cb0]"
                  >
                    Cari Program Magang
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {pengajuanList.map((item) => (
                    <article
                      key={item.id_pengajuan}
                      className="rounded-lg border border-[#e5eaf1] p-4 transition hover:border-[#9cc7f3]"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="text-[10px] font-medium text-slate-400">
                            PENGAJUAN #{item.id_pengajuan}
                          </p>
                          <h4 className="mt-2 text-sm font-bold text-slate-900">
                            {item.program?.nama_program ||
                              "Program tidak tersedia"}
                          </h4>
                          <p className="mt-1 text-[11px] font-medium text-[#0b5cb0]">
                            {item.program?.instansi?.nama_instansi ||
                              "Instansi tidak tersedia"}
                          </p>
                        </div>

                        <span
                          className={`rounded-full border px-3 py-1.5 text-[10px] font-semibold ${
                            statusStyle[item.status] ||
                            "border-slate-200 bg-slate-50 text-slate-600"
                          }`}
                        >
                          {statusLabel[item.status] ||
                            item.status.replaceAll("_", " ")}
                        </span>
                      </div>

                      <div className="mt-4 grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
                        <div>
                          <p className="text-[10px] text-slate-400">
                            Tanggal Pengajuan
                          </p>
                          <p className="mt-1 text-xs font-semibold text-slate-700">
                            {formatDate(item.tanggal_pengajuan)}
                          </p>
                        </div>

                        <div>
                          <p className="text-[10px] text-slate-400">
                            Dosen Pembimbing
                          </p>
                          <p className="mt-1 text-xs font-semibold text-slate-700">
                            {item.id_dosen
                              ? `Dosen #${item.id_dosen}`
                              : "Belum ditentukan"}
                          </p>
                        </div>
                      </div>

                      {item.catatan_mahasiswa && (
                        <div className="mt-4 rounded-lg bg-slate-50 p-3">
                          <p className="text-[10px] font-semibold text-slate-500">
                            Catatan Mahasiswa
                          </p>
                          <p className="mt-1 text-xs leading-5 text-slate-700">
                            {item.catatan_mahasiswa}
                          </p>
                        </div>
                      )}

                      <div className="mt-4 flex flex-wrap gap-4 border-t border-slate-100 pt-3">
                        <button
                          onClick={() =>
                            router.push(
                              `/mahasiswa/pengajuan-magang/${item.id_pengajuan}`
                            )
                          }
                          className="text-xs font-semibold text-[#0f6fd1] hover:underline"
                        >
                          Lihat Detail Pengajuan →
                        </button>

                        {item.program && (
                          <button
                            onClick={() =>
                              router.push(
                                `/mahasiswa/program-magang/${item.id_program}`
                              )
                            }
                            className="text-xs font-semibold text-slate-500 hover:text-[#0f6fd1] hover:underline"
                          >
                            Lihat Informasi Program
                          </button>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            {/* INFORMATION */}
            <section className="rounded-[10px] border border-[#e5eaf1] bg-white p-5 shadow-sm">
              <h3 className="text-sm font-bold text-slate-900">
                Informasi Pengajuan
              </h3>
              <p className="mt-2 text-xs leading-5 text-slate-500">
                Status pengajuan akan diperbarui sesuai proses pemeriksaan
                oleh pihak terkait. Silakan periksa halaman ini secara
                berkala untuk melihat perkembangan pengajuan Anda.
              </p>
            </section>

            {/* FOOTER */}
            <footer className="border-t border-[#e5eaf1] py-5 text-center text-[10px] text-slate-500">
              SIMAGANG — Sistem Informasi Layanan Magang
            </footer>
          </div>
        </main>
      </div>
    </div>
  );
}
