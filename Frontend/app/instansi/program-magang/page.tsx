
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { api, getAuthToken, removeAuthToken } from "../../../lib/api";

interface DokumenPersyaratan {
  id_dokumen_persyaratan: number;
  nama_dokumen: string;
  deskripsi: string | null;
  wajib: boolean;
}

interface ProgramMagang {
  id_program: number;
  nama_program: string;
  deskripsi_pekerjaan: string | null;
  periode_mulai: string | null;
  periode_selesai: string | null;
  persyaratan: string | null;
  link_rekrutmen: string | null;
  status_program: string;
  status_pengajuan: string;
  sumber_program: string;
  catatan_admin: string | null;
  created_at?: string;
  dokumen_persyaratans: DokumenPersyaratan[];
}

interface ProgramResponse {
  message: string;
  total: number;
  data: ProgramMagang[];
}

function formatDate(date?: string | null) {
  if (!date) return "-";

  const parsed = new Date(
    date.length === 10 ? `${date}T00:00:00` : date
  );

  if (Number.isNaN(parsed.getTime())) return "-";

  return parsed.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function statusLabel(status: string) {
  const labels: Record<string, string> = {
    MENUNGGU: "Menunggu Persetujuan",
    DISETUJUI: "Disetujui",
    DITOLAK: "Ditolak",
  };

  return labels[status] || status.replaceAll("_", " ");
}

function statusStyle(status: string) {
  if (status === "DISETUJUI") {
    return "border-green-200 bg-green-50 text-green-700";
  }

  if (status === "DITOLAK") {
    return "border-red-200 bg-red-50 text-red-700";
  }

  return "border-amber-200 bg-amber-50 text-amber-700";
}

export default function ProgramMagangInstansi() {
  const router = useRouter();

  const [programs, setPrograms] = useState<ProgramMagang[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<ProgramMagang | null>(null);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("SEMUA");
  const [deleting, setDeleting] = useState<number | null>(null);

  const loadPrograms = useCallback(async () => {
    if (!getAuthToken()) {
      router.replace("/login");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const result = await api.get<ProgramResponse>(
        "/instansi/program-magang"
      );

      setPrograms(result.data || []);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Gagal mengambil daftar program.";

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
  }, [router]);

  useEffect(() => {
    loadPrograms();
  }, [loadPrograms]);

  const statistics = useMemo(
    () => ({
      total: programs.length,
      menunggu: programs.filter(
        (p) => p.status_pengajuan === "MENUNGGU"
      ).length,
      disetujui: programs.filter(
        (p) => p.status_pengajuan === "DISETUJUI"
      ).length,
      ditolak: programs.filter(
        (p) => p.status_pengajuan === "DITOLAK"
      ).length,
    }),
    [programs]
  );

  const filteredPrograms = useMemo(() => {
    return programs.filter((program) => {
      const matchSearch = program.nama_program
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchStatus =
        filterStatus === "SEMUA" ||
        program.status_pengajuan === filterStatus;

      return matchSearch && matchStatus;
    });
  }, [programs, search, filterStatus]);

  async function handleDelete(program: ProgramMagang) {
    const confirmed = window.confirm(
      `Yakin ingin menghapus program "${program.nama_program}"?`
    );

    if (!confirmed) return;

    setDeleting(program.id_program);

    try {
      await api.delete(
        `/instansi/program-magang/${program.id_program}`
      );

      setPrograms((current) =>
        current.filter(
          (item) => item.id_program !== program.id_program
        )
      );

      if (selected?.id_program === program.id_program) {
        setSelected(null);
      }

      alert("Program berhasil dihapus.");
    } catch (err) {
      alert(
        err instanceof Error
          ? err.message
          : "Gagal menghapus program."
      );
    } finally {
      setDeleting(null);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <p className="text-xs text-slate-500">
          Memuat daftar program magang...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-white p-8 text-center">
        <p className="text-sm font-semibold text-red-600">{error}</p>
        <button
          onClick={loadPrograms}
          className="mt-4 rounded-lg bg-[#0f6fd1] px-5 py-2.5 text-xs font-semibold text-white"
        >
          Coba Lagi
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-6">
      {/* HEADER */}
      <section>
        <p className="text-[11px] text-slate-500">
          Portal Instansi / Program Magang
        </p>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#0f172a]">
              Program Magang
            </h1>
            <p className="mt-2 text-xs text-slate-500">
              Kelola dan pantau seluruh program magang yang telah Anda daftarkan.
            </p>
          </div>

          <button
            onClick={() => router.push("/instansi/ajukan-program")}
            className="rounded-lg bg-[#0f6fd1] px-4 py-3 text-xs font-semibold text-white hover:bg-[#0b5cb0]"
          >
            + Ajukan Program Magang
          </button>
        </div>
      </section>

      {/* STATISTICS */}
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl bg-[#17708f] p-4 text-white">
          <p className="text-xs">Total Program</p>
          <p className="mt-2 text-2xl font-bold">{statistics.total}</p>
        </div>

        <div className="rounded-xl bg-[#c18a25] p-4 text-white">
          <p className="text-xs">Menunggu Persetujuan</p>
          <p className="mt-2 text-2xl font-bold">{statistics.menunggu}</p>
        </div>

        <div className="rounded-xl bg-[#257d52] p-4 text-white">
          <p className="text-xs">Disetujui</p>
          <p className="mt-2 text-2xl font-bold">{statistics.disetujui}</p>
        </div>

        <div className="rounded-xl bg-[#c0403c] p-4 text-white">
          <p className="text-xs">Ditolak</p>
          <p className="mt-2 text-2xl font-bold">{statistics.ditolak}</p>
        </div>
      </section>

      {/* PROGRAM LIST */}
      <section className="rounded-xl border border-[#e5eaf1] bg-white p-5 shadow-sm">
        <div className="mb-5">
          <h2 className="text-sm font-bold text-slate-900">
            Daftar Program Terdaftar
          </h2>
          <p className="mt-1 text-[11px] text-slate-500">
            Pilih program untuk melihat informasi lengkapnya.
          </p>
        </div>

        <div className="mb-5 flex flex-col gap-3 sm:flex-row">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama program..."
            className="min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-2.5 text-xs outline-none focus:border-blue-400"
          />

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-blue-400"
          >
            <option value="SEMUA">Semua Status</option>
            <option value="MENUNGGU">Menunggu Persetujuan</option>
            <option value="DISETUJUI">Disetujui</option>
            <option value="DITOLAK">Ditolak</option>
          </select>
        </div>

        {filteredPrograms.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-10 text-center">
            <p className="text-sm font-semibold text-slate-700">
              {programs.length === 0
                ? "Belum ada program magang."
                : "Program tidak ditemukan."}
            </p>
            <p className="mt-2 text-xs text-slate-500">
              {programs.length === 0
                ? "Silakan daftarkan program magang pertama instansi Anda."
                : "Coba ubah kata kunci atau filter status."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left">
              <thead>
                <tr className="border-y border-slate-100 bg-slate-50">
                  <th className="px-4 py-3 text-[10px] font-semibold text-slate-500">
                    PROGRAM
                  </th>
                  <th className="px-4 py-3 text-[10px] font-semibold text-slate-500">
                    PERIODE
                  </th>
                  <th className="px-4 py-3 text-[10px] font-semibold text-slate-500">
                    STATUS
                  </th>
                  <th className="px-4 py-3 text-center text-[10px] font-semibold text-slate-500">
                    AKSI
                  </th>
                </tr>
              </thead>

              <tbody>
                {filteredPrograms.map((program) => (
                  <tr
                    key={program.id_program}
                    className="border-b border-slate-100 hover:bg-slate-50"
                  >
                    <td className="px-4 py-4">
                      <p className="text-xs font-bold text-slate-800">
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
                        className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold ${statusStyle(
                          program.status_pengajuan
                        )}`}
                      >
                        {statusLabel(program.status_pengajuan)}
                      </span>
                    </td>

                    <td className="px-4 py-4">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => setSelected(program)}
                          className="rounded-lg border border-blue-200 px-3 py-2 text-[10px] font-semibold text-blue-700 hover:bg-blue-50"
                        >
                          Detail
                        </button>

                        {program.status_pengajuan === "MENUNGGU" && (
                          <button
                            disabled={deleting === program.id_program}
                            onClick={() => handleDelete(program)}
                            className="rounded-lg border border-red-200 px-3 py-2 text-[10px] font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                          >
                            {deleting === program.id_program
                              ? "Menghapus..."
                              : "Hapus"}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <p className="mt-4 text-[10px] text-slate-400">
          Menampilkan {filteredPrograms.length} dari {programs.length} program.
        </p>
      </section>

      {/* DETAIL PANEL */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white shadow-xl">
            <div className="sticky top-0 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-4">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Detail Program Magang
                </h2>
                <p className="mt-1 text-[10px] text-slate-500">
                  Program #{selected.id_program}
                </p>
              </div>

              <button
                onClick={() => setSelected(null)}
                className="rounded-lg px-3 py-2 text-lg text-slate-400 hover:bg-slate-100"
              >
                ×
              </button>
            </div>

            <div className="space-y-5 p-5">
              <div>
                <p className="text-[10px] font-semibold text-slate-400">
                  NAMA PROGRAM
                </p>
                <h3 className="mt-1 text-lg font-bold text-slate-900">
                  {selected.nama_program}
                </h3>
                <span
                  className={`mt-3 inline-block rounded-full border px-3 py-1 text-[10px] font-semibold ${statusStyle(
                    selected.status_pengajuan
                  )}`}
                >
                  {statusLabel(selected.status_pengajuan)}
                </span>
              </div>

              <div className="grid gap-4 rounded-lg bg-slate-50 p-4 sm:grid-cols-2">
                <div>
                  <p className="text-[10px] text-slate-400">Periode Mulai</p>
                  <p className="mt-1 text-xs font-semibold text-slate-700">
                    {formatDate(selected.periode_mulai)}
                  </p>
                </div>

                <div>
                  <p className="text-[10px] text-slate-400">Periode Selesai</p>
                  <p className="mt-1 text-xs font-semibold text-slate-700">
                    {formatDate(selected.periode_selesai)}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-xs font-bold text-slate-800">
                  Deskripsi Pekerjaan
                </p>
                <p className="mt-2 whitespace-pre-wrap text-xs leading-6 text-slate-600">
                  {selected.deskripsi_pekerjaan || "Belum ada deskripsi."}
                </p>
              </div>

              <div>
                <p className="text-xs font-bold text-slate-800">
                  Persyaratan Umum
                </p>
                <p className="mt-2 whitespace-pre-wrap text-xs leading-6 text-slate-600">
                  {selected.persyaratan || "Tidak ada persyaratan umum."}
                </p>
              </div>

              <div>
                <p className="text-xs font-bold text-slate-800">
                  Dokumen Persyaratan
                </p>

                <div className="mt-2 space-y-2">
                  {(selected.dokumen_persyaratans || []).length === 0 ? (
                    <p className="text-xs text-slate-500">
                      Tidak ada dokumen persyaratan.
                    </p>
                  ) : (
                    selected.dokumen_persyaratans.map((dokumen) => (
                      <div
                        key={dokumen.id_dokumen_persyaratan}
                        className="rounded-lg border border-slate-200 p-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-xs font-semibold text-slate-700">
                            {dokumen.nama_dokumen}
                          </p>
                          <span
                            className={`rounded-full px-2 py-1 text-[9px] font-semibold ${
                              dokumen.wajib
                                ? "bg-red-50 text-red-600"
                                : "bg-slate-100 text-slate-500"
                            }`}
                          >
                            {dokumen.wajib ? "Wajib" : "Opsional"}
                          </span>
                        </div>
                        {dokumen.deskripsi && (
                          <p className="mt-1 text-[10px] text-slate-500">
                            {dokumen.deskripsi}
                          </p>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>

              {selected.link_rekrutmen && (
                <div>
                  <p className="text-xs font-bold text-slate-800">
                    Link Rekrutmen
                  </p>
                  <a
                    href={selected.link_rekrutmen}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 block break-all text-xs text-blue-600 hover:underline"
                  >
                    {selected.link_rekrutmen}
                  </a>
                </div>
              )}

              {selected.status_pengajuan === "DITOLAK" && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-4">
                  <p className="text-xs font-bold text-red-700">
                    Catatan Admin
                  </p>
                  <p className="mt-2 whitespace-pre-wrap text-xs leading-5 text-red-600">
                    {selected.catatan_admin || "Tidak ada catatan dari admin."}
                  </p>
                </div>
              )}

              {selected.status_pengajuan === "MENUNGGU" && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
                  <p className="text-[11px] leading-5 text-amber-800">
                    Program sedang menunggu pemeriksaan Admin. Program hanya
                    dapat dihapus selama masih dalam status menunggu.
                  </p>
                </div>
              )}
            </div>

            <div className="flex justify-end border-t border-slate-100 px-5 py-4">
              <button
                onClick={() => setSelected(null)}
                className="rounded-lg bg-slate-100 px-5 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-200"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      <footer className="border-t border-[#e5eaf1] py-5 text-center text-[10px] text-slate-500">
        SIMAGANG — Sistem Informasi Layanan Magang
      </footer>
    </div>
  );
}
