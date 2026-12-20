
"use client";

import { useEffect, useState } from "react";
import { api, getAuthToken, removeAuthToken } from "../../../lib/api";
import { useRouter } from "next/navigation";

interface ProgramMagang {
  id_program: number;
  nama_program: string;
  deskripsi_pekerjaan: string;
  periode_mulai: string;
  periode_selesai: string;
  persyaratan: string;
  link_rekrutmen: string;
  status_program: string;
  instansi: {
    id_instansi: number;
    nama_instansi: string;
  };
}

interface ProgramResponse {
  success: boolean;
  total: number;
  data: ProgramMagang[];
}

export default function ProgramMagangPage() {
  const router = useRouter();

  const [programs, setPrograms] = useState<ProgramMagang[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchPrograms() {
      if (!getAuthToken()) {
        router.replace("/login");
        return;
      }

      try {
        const response = await api.get<ProgramResponse>("/program-magang");
        setPrograms(response.data);
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Gagal mengambil program magang.";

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

    fetchPrograms();
  }, [router]);

  const formatDate = (date: string) =>
    new Date(`${date}T00:00:00`).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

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

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f3f6fb]">
        <p className="text-sm text-slate-500">
          Memuat program magang...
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

        <button
          onClick={handleLogout}
          className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50"
        >
          Keluar
        </button>
      </header>

      <div className="mx-auto flex max-w-[1600px]">
        {/* SIDEBAR */}
        <aside className="sticky top-[64px] hidden h-[calc(100vh-64px)] w-[245px] shrink-0 overflow-y-auto border-r border-[#e5eaf1] bg-white px-4 py-6 lg:block">
          <p className="mb-2 px-2 text-[10px] font-bold tracking-wider text-[#5b6b7e]">
            HALAMAN
          </p>

          <nav className="space-y-1">
            <button
              onClick={() => router.push("/mahasiswa/dashboard")}
              className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left text-xs text-slate-700 transition hover:bg-slate-50"
            >
              <span>▦</span> Dashboard
            </button>
          </nav>

          <p className="mb-2 mt-7 px-2 text-[10px] font-bold tracking-wider text-[#5b6b7e]">
            JENIS LAYANAN
          </p>

          <nav className="space-y-1">
            <button
              onClick={() => router.push("/mahasiswa/program-magang")}
              className="flex w-full items-center gap-3 rounded-md bg-[#e6f1fe] px-3 py-2.5 text-left text-xs font-semibold text-[#0b5cb0]"
            >
              <span>▣</span> Program Magang
            </button>

            <button
              onClick={() => router.push("/mahasiswa/dashboard#pengajuan")}
              className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left text-xs text-slate-700 transition hover:bg-slate-50"
            >
              <span>▤</span> Pengajuan Magang
            </button>

            <button
              onClick={() => router.push("/mahasiswa/rekomendasi-ai")}
              className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left text-xs text-slate-700 transition hover:bg-slate-50"
            >
              <span>✧</span> Rekomendasi Mata Kuliah
            </button>

            <button
              onClick={() => router.push("/mahasiswa/dashboard#konversi")}
              className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left text-xs text-slate-700 transition hover:bg-slate-50"
            >
              <span>▧</span> Konversi SKS
            </button>
          </nav>

          <p className="mb-2 mt-7 px-2 text-[10px] font-bold tracking-wider text-[#5b6b7e]">
            AKUN
          </p>

          <nav>
            <button
              onClick={() => router.push("/mahasiswa/dashboard#profil")}
              className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left text-xs text-slate-700 transition hover:bg-slate-50"
            >
              <span>◉</span> Profil Mahasiswa
            </button>
          </nav>

          <div className="mt-10 rounded-lg border border-[#e5eaf1] bg-[#f8fafc] p-3">
            <p className="text-[11px] font-semibold text-slate-700">
              Pusat Layanan Magang
            </p>
            <p className="mt-1 text-[10px] leading-5 text-slate-500">
              Temukan program magang yang sesuai dengan kebutuhan akademik Anda.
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
                Layanan Mahasiswa / Program Magang
              </p>

              <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold text-[#0f172a] md:text-2xl">
                    Daftar Program Magang
                  </h2>
                  <p className="mt-2 max-w-2xl text-xs leading-6 text-[#5b6b7e]">
                    Temukan berbagai kesempatan magang yang telah disetujui
                    administrator dan sesuai dengan minat serta bidang keahlian Anda.
                  </p>
                </div>

                <div className="rounded-lg border border-[#d5e7fa] bg-[#eaf4ff] px-4 py-3">
                  <p className="text-[10px] text-[#52718f]">
                    Program tersedia
                  </p>
                  <p className="mt-1 text-xl font-bold text-[#0b5cb0]">
                    {programs.length}
                  </p>
                </div>
              </div>
            </section>

            {/* PROGRAM LIST */}
            <section className="rounded-[10px] border border-[#e5eaf1] bg-white p-5 shadow-sm">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Program Magang Tersedia
                  </h3>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Daftar program aktif dan telah disetujui.
                  </p>
                </div>

                <span className="rounded-full bg-[#e3f4ea] px-3 py-1.5 text-[10px] font-semibold text-[#17623c]">
                  Program Aktif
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
              ) : programs.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
                  <p className="text-sm font-semibold text-slate-700">
                    Belum ada program magang tersedia.
                  </p>
                  <p className="mt-2 text-xs text-slate-500">
                    Silakan periksa kembali nanti.
                  </p>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {programs.map((program) => (
                    <article
                      key={program.id_program}
                      className="flex flex-col rounded-lg border border-[#e5eaf1] bg-white p-4 transition duration-200 hover:-translate-y-0.5 hover:border-[#9cc7f3] hover:shadow-md"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="rounded-full bg-[#e3f4ea] px-2.5 py-1 text-[10px] font-semibold text-[#17623c]">
                          {program.status_program}
                        </span>

                        <span className="text-[10px] text-slate-400">
                          #{program.id_program}
                        </span>
                      </div>

                      <h4 className="mt-4 text-sm font-bold leading-6 text-slate-900">
                        {program.nama_program}
                      </h4>

                      <p className="mt-1 text-[11px] font-medium text-[#0b5cb0]">
                        {program.instansi?.nama_instansi || "Instansi tidak diketahui"}
                      </p>

                      <p className="mt-3 line-clamp-3 text-[11px] leading-5 text-slate-600">
                        {program.deskripsi_pekerjaan}
                      </p>

                      <div className="mt-4 space-y-3 border-t border-slate-100 pt-3">
                        <div>
                          <p className="text-[10px] text-slate-500">
                            Periode Magang
                          </p>
                          <p className="mt-1 text-[11px] font-medium text-slate-700">
                            {formatDate(program.periode_mulai)} –{" "}
                            {formatDate(program.periode_selesai)}
                          </p>
                        </div>

                        <div>
                          <p className="text-[10px] text-slate-500">
                            Persyaratan
                          </p>
                          <p className="mt-1 line-clamp-2 text-[11px] leading-5 text-slate-700">
                            {program.persyaratan}
                          </p>
                        </div>
                      </div>

                      <div className="mt-auto flex gap-2 pt-5">
                        <button
                          onClick={() =>
                            router.push(
                              `/mahasiswa/program-magang/${program.id_program}`
                            )
                          }
                          className="flex-1 rounded-lg bg-[#0f6fd1] px-3 py-2.5 text-[11px] font-semibold text-white transition hover:bg-[#0b5cb0]"
                        >
                          Lihat Detail
                        </button>

                        <a
                          href={program.link_rekrutmen}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-center rounded-lg border border-[#d5e7fa] px-3 py-2.5 text-[11px] font-semibold text-[#0b5cb0] transition hover:bg-[#e6f1fe]"
                        >
                          Rekrutmen ↗
                        </a>
                      </div>
                    </article>
                  ))}
                </div>
              )}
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
