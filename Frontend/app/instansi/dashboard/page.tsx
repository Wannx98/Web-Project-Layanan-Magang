
"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { api, getAuthToken, removeAuthToken } from "../../../lib/api";

interface ProgramMagang {
  id_program: number;
  nama_program: string;
  deskripsi_pekerjaan: string | null;
  periode_mulai: string | null;
  periode_selesai: string | null;
  status_program: string;
  status_pengajuan: string;
  sumber_program: string;
  catatan_admin: string | null;
  created_at?: string;
}

interface ProgramResponse {
  message: string;
  total: number;
  data: ProgramMagang[];
}

interface ProfileResponse {
  message: string;
  data: {
    id_instansi?: number;
    nama_instansi: string;
    alamat?: string;
    website?: string | null;
    kontak_email?: string;
    user?: {
      name?: string;
      email?: string;
    };
  };
}

function formatDate(date?: string | null) {
  if (!date) return "-";

  const parsed = new Date(
    date.length === 10 ? `${date}T00:00:00` : date
  );

  if (Number.isNaN(parsed.getTime())) return "-";

  return parsed.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function statusLabel(status: string) {
  const labels: Record<string, string> = {
    MENUNGGU: "Menunggu Pemeriksaan",
    DISETUJUI: "Disetujui",
    DITOLAK: "Ditolak",
    AKTIF: "Aktif",
    NONAKTIF: "Nonaktif",
  };

  return labels[status] || status.replaceAll("_", " ");
}

function statusStyle(status: string) {
  if (status === "DISETUJUI" || status === "AKTIF") {
    return "border-green-200 bg-green-50 text-green-700";
  }

  if (status === "DITOLAK") {
    return "border-red-200 bg-red-50 text-red-700";
  }

  return "border-amber-200 bg-amber-50 text-amber-700";
}

export default function InstansiDashboard() {
  const router = useRouter();

  const [programs, setPrograms] = useState<ProgramMagang[]>([]);
  const [namaInstansi, setNamaInstansi] = useState("Instansi");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadDashboard() {
      if (!getAuthToken()) {
        router.replace("/login");
        return;
      }

      try {
        const [programResult, profileResult] = await Promise.all([
          api.get<ProgramResponse>("/instansi/program-magang"),
          api.get<ProfileResponse>("/instansi/profile"),
        ]);

        setPrograms(programResult.data || []);

        const profile = profileResult.data;

        setNamaInstansi(
          profile?.nama_instansi ||
          profile?.user?.name ||
          "Instansi"
        );
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Gagal mengambil data dashboard.";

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

    loadDashboard();
  }, [router]);

  const statistics = useMemo(() => {
    return {
      total: programs.length,
      menunggu: programs.filter(
        (item) => item.status_pengajuan === "MENUNGGU"
      ).length,
      disetujui: programs.filter(
        (item) => item.status_pengajuan === "DISETUJUI"
      ).length,
      ditolak: programs.filter(
        (item) => item.status_pengajuan === "DITOLAK"
      ).length,
    };
  }, [programs]);

  const latestPrograms = useMemo(() => {
    return [...programs]
      .sort((a, b) => b.id_program - a.id_program)
      .slice(0, 5);
  }, [programs]);

  const initialNama = namaInstansi.trim().charAt(0).toUpperCase() || "I";

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <p className="text-sm text-slate-500">
          Memuat dashboard instansi...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
        <p className="text-sm text-red-600">{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="rounded-lg bg-[#0f6fd1] px-5 py-2.5 text-xs font-semibold text-white"
        >
          Coba Lagi
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-6">

      {/* PAGE TITLE */}
      <section>
        <p className="text-[11px] text-slate-500">
          Portal Instansi / Dashboard
        </p>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-[#0f172a] md:text-2xl">
              Dashboard Instansi
            </h1>
            <p className="mt-2 max-w-2xl text-xs leading-6 text-[#5b6b7e]">
              Kelola program magang yang Anda ajukan dan pantau proses
              pemeriksaan program melalui SIMAGANG.
            </p>
          </div>

          <button
            onClick={() => router.push("/instansi/ajukan-program")}
            className="rounded-lg bg-[#0f6fd1] px-4 py-3 text-xs font-semibold text-white shadow-sm transition hover:bg-[#0b5cb0]"
          >
            + Ajukan Program Magang
          </button>
        </div>
      </section>

      {/* WELCOME */}
      <section className="rounded-[10px] border border-[#e5eaf1] bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#e6f1fe] text-xl font-bold text-[#0b5cb0]">
              {initialNama}
            </div>

            <div>
              <p className="text-[11px] text-slate-500">
                Selamat datang di Portal Instansi
              </p>

              <h2 className="mt-1 text-base font-bold text-slate-900">
                {namaInstansi}
              </h2>

              <p className="mt-1 text-[11px] text-slate-500">
                Kelola kesempatan magang untuk mahasiswa.
              </p>
            </div>
          </div>

          <span className="rounded-full bg-[#e3f4ea] px-3 py-1.5 text-[10px] font-semibold text-[#17623c]">
            Akun Instansi
          </span>
        </div>
      </section>

      {/* STATISTICS */}
      <section>
        <div className="mb-3 flex items-center gap-2">
          <span className="h-4 w-[3px] rounded bg-[#0f6fd1]" />
          <h3 className="text-sm font-bold text-slate-900">
            Statistik Program Magang
          </h3>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-[10px] bg-[#17708f] p-4 text-white">
            <p className="text-xs">Total Program</p>
            <p className="mt-2 text-2xl font-bold">
              {statistics.total}
            </p>
            <p className="mt-1 text-[10px] text-white/75">
              Seluruh program yang diajukan
            </p>
          </div>

          <div className="rounded-[10px] bg-[#bd8422] p-4 text-white">
            <p className="text-xs">Menunggu Pemeriksaan</p>
            <p className="mt-2 text-2xl font-bold">
              {statistics.menunggu}
            </p>
            <p className="mt-1 text-[10px] text-white/75">
              Menunggu pemeriksaan Admin
            </p>
          </div>

          <div className="rounded-[10px] bg-[#257d52] p-4 text-white">
            <p className="text-xs">Disetujui</p>
            <p className="mt-2 text-2xl font-bold">
              {statistics.disetujui}
            </p>
            <p className="mt-1 text-[10px] text-white/75">
              Program lolos pemeriksaan
            </p>
          </div>

          <div className="rounded-[10px] bg-[#c0403c] p-4 text-white">
            <p className="text-xs">Ditolak</p>
            <p className="mt-2 text-2xl font-bold">
              {statistics.ditolak}
            </p>
            <p className="mt-1 text-[10px] text-white/75">
              Program yang ditolak Admin
            </p>
          </div>
        </div>
      </section>

      {/* LATEST PROGRAMS */}
      <section className="rounded-[10px] border border-[#e5eaf1] bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Program Magang Terbaru
            </h3>
            <p className="mt-1 text-[11px] text-slate-500">
              Lima program terakhir yang Anda ajukan.
            </p>
          </div>

          <button
            onClick={() => router.push("/instansi/program-magang")}
            className="text-xs font-bold text-[#0b5cb0] hover:underline"
          >
            Lihat Semua →
          </button>
        </div>

        {latestPrograms.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
            <p className="text-xs font-medium text-slate-600">
              Belum ada program magang yang diajukan.
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              Mulai dengan mengajukan program magang pertama Anda.
            </p>

            <button
              onClick={() => router.push("/instansi/ajukan-program")}
              className="mt-4 rounded-lg bg-[#0f6fd1] px-4 py-2.5 text-[11px] font-semibold text-white"
            >
              Ajukan Program
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] border-collapse text-left">
              <thead>
                <tr className="border-y border-slate-100 bg-slate-50">
                  <th className="px-4 py-3 text-[10px] font-semibold text-slate-500">
                    PROGRAM
                  </th>
                  <th className="px-4 py-3 text-[10px] font-semibold text-slate-500">
                    PERIODE
                  </th>
                  <th className="px-4 py-3 text-[10px] font-semibold text-slate-500">
                    STATUS PENGAJUAN
                  </th>
                </tr>
              </thead>

              <tbody>
                {latestPrograms.map((program) => (
                  <tr
                    key={program.id_program}
                    className="border-b border-slate-100 transition hover:bg-slate-50"
                  >
                    <td className="px-4 py-4">
                      <p className="text-xs font-semibold text-slate-800">
                        {program.nama_program}
                      </p>
                      <p className="mt-1 text-[10px] text-slate-400">
                        Program #{program.id_program}
                      </p>
                    </td>

                    <td className="px-4 py-4 text-[11px] text-slate-600">
                      {formatDate(program.periode_mulai)}
                      {" – "}
                      {formatDate(program.periode_selesai)}
                    </td>

                    <td className="px-4 py-4">
                      <span
                        className={`inline-block rounded-full border px-2.5 py-1 text-[10px] font-semibold ${statusStyle(
                          program.status_pengajuan
                        )}`}
                      >
                        {statusLabel(program.status_pengajuan)}
                      </span>

                      {program.status_pengajuan === "DITOLAK" &&
                        program.catatan_admin && (
                          <p className="mt-1 max-w-[200px] text-[10px] text-red-600">
                            Catatan: {program.catatan_admin}
                          </p>
                        )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* QUICK ACCESS */}
      <section>
        <h3 className="mb-3 text-sm font-bold text-slate-900">
          Akses Cepat
        </h3>

        <div className="grid gap-4 md:grid-cols-3">
          <button
            onClick={() => router.push("/instansi/program-magang")}
            className="rounded-[10px] border border-[#e5eaf1] bg-white p-5 text-left shadow-sm transition hover:border-[#9cc7f3]"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-lg text-[#0f6fd1]">
              ▣
            </div>
            <h4 className="mt-3 text-xs font-bold text-slate-900">
              Kelola Program
            </h4>
            <p className="mt-2 text-[11px] leading-5 text-slate-500">
              Lihat dan perbarui program magang yang telah diajukan.
            </p>
          </button>

          <button
            onClick={() => router.push("/instansi/ajukan-program")}
            className="rounded-[10px] border border-[#e5eaf1] bg-white p-5 text-left shadow-sm transition hover:border-[#9cc7f3]"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-lg text-[#0f6fd1]">
              ＋
            </div>
            <h4 className="mt-3 text-xs font-bold text-slate-900">
              Ajukan Program Baru
            </h4>
            <p className="mt-2 text-[11px] leading-5 text-slate-500">
              Publikasikan kesempatan magang baru untuk mahasiswa.
            </p>
          </button>

          <button
            onClick={() => router.push("/instansi/pelamar")}
            className="rounded-[10px] border border-[#e5eaf1] bg-white p-5 text-left shadow-sm transition hover:border-[#9cc7f3]"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-lg text-[#0f6fd1]">
              ♙
            </div>
            <h4 className="mt-3 text-xs font-bold text-slate-900">
              Pelamar Magang
            </h4>
            <p className="mt-2 text-[11px] leading-5 text-slate-500">
              Lihat kandidat mahasiswa yang menunggu konfirmasi instansi.
            </p>
          </button>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-[#e5eaf1] py-5 text-center text-[10px] text-slate-500">
        SIMAGANG — Sistem Informasi Layanan Magang
      </footer>
    </div>
  );
}
