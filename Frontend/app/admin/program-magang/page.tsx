
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "../../../lib/api";

type Instansi = {
  id_instansi: number;
  nama_instansi: string;
};

type ProgramMagang = {
  id_program: number;
  id_instansi: number;
  nama_program: string;
  deskripsi_pekerjaan: string | null;
  periode_mulai: string | null;
  periode_selesai: string | null;
  persyaratan: string | null;
  link_rekrutmen: string | null;
  status_program: string;
  sumber_program: string;
  status_pengajuan: string;
  catatan_admin: string | null;
  instansi?: Instansi;
};

type ListResponse<T> = {
  message: string;
  total: number;
  data: T[];
};

type DetailResponse<T> = {
  message: string;
  data: T;
};

type FilterStatus = "SEMUA" | "MENUNGGU" | "DISETUJUI" | "DITOLAK";

const initialForm = {
  id_instansi: "",
  nama_program: "",
  deskripsi_pekerjaan: "",
  periode_mulai: "",
  periode_selesai: "",
  persyaratan: "",
  link_rekrutmen: "",
};

function formatDate(date: string | null) {
  if (!date) return "-";

  return new Date(`${date.slice(0, 10)}T00:00:00`).toLocaleDateString(
    "id-ID",
    {
      day: "numeric",
      month: "long",
      year: "numeric",
    }
  );
}

function statusLabel(status: string) {
  const labels: Record<string, string> = {
    MENUNGGU: "Menunggu",
    DISETUJUI: "Disetujui",
    DITOLAK: "Ditolak",
  };

  return labels[status] ?? status;
}

function statusStyle(status: string) {
  if (status === "DISETUJUI") {
    return "bg-green-50 text-green-700 border-green-200";
  }

  if (status === "DITOLAK") {
    return "bg-red-50 text-red-700 border-red-200";
  }

  return "bg-amber-50 text-amber-700 border-amber-200";
}

export default function ProgramMagangAdminPage() {
  const [programs, setPrograms] = useState<ProgramMagang[]>([]);
  const [instansi, setInstansi] = useState<Instansi[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] =
    useState<FilterStatus>("SEMUA");

  const [showCreate, setShowCreate] = useState(false);
  const [selectedProgram, setSelectedProgram] =
    useState<ProgramMagang | null>(null);

  const [reviewNote, setReviewNote] = useState("");
  const [reviewing, setReviewing] = useState(false);

  const [form, setForm] = useState(initialForm);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [programResponse, instansiResponse] = await Promise.all([
        api.get<ListResponse<ProgramMagang>>("/admin/program-magang"),
        api.get<ListResponse<Instansi>>("/admin/instansi"),
      ]);

      setPrograms(programResponse.data);
      setInstansi(instansiResponse.data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal mengambil data program magang."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const stats = useMemo(() => {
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

  const filteredPrograms = useMemo(() => {
    return programs.filter((item) => {
      const keyword = search.toLowerCase();

      const matchSearch =
        item.nama_program.toLowerCase().includes(keyword) ||
        (item.instansi?.nama_instansi ?? "")
          .toLowerCase()
          .includes(keyword) ||
        item.sumber_program.toLowerCase().includes(keyword);

      const matchStatus =
        filterStatus === "SEMUA" ||
        item.status_pengajuan === filterStatus;

      return matchSearch && matchStatus;
    });
  }, [programs, search, filterStatus]);

  const createProgram = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const payload = {
        ...form,
        id_instansi: Number(form.id_instansi),
        deskripsi_pekerjaan: form.deskripsi_pekerjaan || null,
        periode_mulai: form.periode_mulai || null,
        periode_selesai: form.periode_selesai || null,
        persyaratan: form.persyaratan || null,
        link_rekrutmen: form.link_rekrutmen || null,
      };

      const response = await api.post<{ message: string }>(
        "/admin/program-magang",
        payload
      );

      setSuccess(response.message);
      setShowCreate(false);
      setForm(initialForm);

      await loadData();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal membuat program magang."
      );
    } finally {
      setSaving(false);
    }
  };

  const reviewProgram = async (
    status: "DISETUJUI" | "DITOLAK"
  ) => {
    if (!selectedProgram) return;

    if (status === "DITOLAK" && !reviewNote.trim()) {
      setError("Catatan wajib diisi jika program ditolak.");
      return;
    }

    try {
      setReviewing(true);
      setError("");
      setSuccess("");

      const response = await api.put<{ message: string }>(
        `/admin/program-magang/${selectedProgram.id_program}/review`,
        {
          status_pengajuan: status,
          catatan_admin: reviewNote.trim() || null,
        }
      );

      setSuccess(response.message);
      setSelectedProgram(null);
      setReviewNote("");

      await loadData();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal memproses program magang."
      );
    } finally {
      setReviewing(false);
    }
  };

  const openDetail = async (item: ProgramMagang) => {
    setSelectedProgram(item);
    setReviewNote("");
    setError("");
  };

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Program Magang
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Kelola program magang dan verifikasi pengajuan dari instansi.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setForm(initialForm);
            setError("");
            setShowCreate(true);
          }}
          className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
        >
          + Tambah Program
        </button>
      </div>

      {/* ALERT */}
      {error && (
        <div className="flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{error}</span>
          <button onClick={() => setError("")}>×</button>
        </div>
      )}

      {success && (
        <div className="flex items-start justify-between gap-3 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          <span>{success}</span>
          <button onClick={() => setSuccess("")}>×</button>
        </div>
      )}

      {/* STATISTICS */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {[
          {
            label: "Total Program",
            value: stats.total,
            color: "text-slate-800",
          },
          {
            label: "Menunggu Review",
            value: stats.menunggu,
            color: "text-amber-600",
          },
          {
            label: "Disetujui",
            value: stats.disetujui,
            color: "text-green-600",
          },
          {
            label: "Ditolak",
            value: stats.ditolak,
            color: "text-red-600",
          },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <p className="text-sm text-slate-500">{item.label}</p>
            <p className={`mt-2 text-3xl font-bold ${item.color}`}>
              {item.value}
            </p>
          </div>
        ))}
      </div>

      {/* PROGRAM LIST */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-800">
              Daftar Program Magang
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Program yang dibuat Admin dan diajukan oleh Instansi.
            </p>
          </div>

          <button
            onClick={loadData}
            disabled={loading}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            ↻ Refresh
          </button>
        </div>

        {/* FILTER */}
        <div className="mb-4 flex flex-col gap-3 lg:flex-row">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama program atau instansi..."
            className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />

          <select
            value={filterStatus}
            onChange={(e) =>
              setFilterStatus(e.target.value as FilterStatus)
            }
            className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-blue-500 lg:w-52"
          >
            <option value="SEMUA">Semua Status</option>
            <option value="MENUNGGU">Menunggu</option>
            <option value="DISETUJUI">Disetujui</option>
            <option value="DITOLAK">Ditolak</option>
          </select>
        </div>

        {/* TABLE */}
        {loading ? (
          <div className="py-16 text-center text-sm text-slate-500">
            Memuat data program magang...
          </div>
        ) : filteredPrograms.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 py-16 text-center">
            <p className="font-semibold text-slate-600">
              Tidak ada program ditemukan.
            </p>
            <p className="mt-1 text-sm text-slate-400">
              Coba ubah pencarian atau filter status.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-4 py-3">Program</th>
                  <th className="px-4 py-3">Instansi</th>
                  <th className="px-4 py-3">Sumber</th>
                  <th className="px-4 py-3">Periode</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>

              <tbody>
                {filteredPrograms.map((item) => (
                  <tr
                    key={item.id_program}
                    className="border-b border-slate-100 last:border-0 hover:bg-slate-50"
                  >
                    <td className="px-4 py-4">
                      <p className="font-semibold text-slate-800">
                        {item.nama_program}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        ID Program: {item.id_program}
                      </p>
                    </td>

                    <td className="px-4 py-4 text-slate-600">
                      {item.instansi?.nama_instansi ?? "-"}
                    </td>

                    <td className="px-4 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                          item.sumber_program === "ADMIN"
                            ? "bg-blue-50 text-blue-700"
                            : "bg-purple-50 text-purple-700"
                        }`}
                      >
                        {item.sumber_program === "ADMIN"
                          ? "Admin"
                          : "Instansi"}
                      </span>
                    </td>

                    <td className="px-4 py-4 text-xs text-slate-500">
                      <p>{formatDate(item.periode_mulai)}</p>
                      <p className="mt-1">
                        s/d {formatDate(item.periode_selesai)}
                      </p>
                    </td>

                    <td className="px-4 py-4">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${statusStyle(
                          item.status_pengajuan
                        )}`}
                      >
                        {statusLabel(item.status_pengajuan)}
                      </span>
                    </td>

                    <td className="px-4 py-4 text-right">
                      <button
                        onClick={() => openDetail(item)}
                        className="rounded-lg border border-blue-200 px-3 py-2 text-xs font-semibold text-blue-600 hover:bg-blue-50"
                      >
                        Detail
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-4 border-t border-slate-100 pt-4 text-xs text-slate-500">
          Menampilkan {filteredPrograms.length} dari {programs.length} program.
        </div>
      </section>

      {/* CREATE MODAL */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/50 p-4">
          <div className="my-auto w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-6 flex items-start justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-800">
                  Tambah Program Magang
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Program akan langsung diterbitkan setelah disimpan.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="text-2xl text-slate-400 hover:text-slate-700"
              >
                ×
              </button>
            </div>

            <form onSubmit={createProgram} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Instansi
                </label>
                <select
                  required
                  value={form.id_instansi}
                  onChange={(e) =>
                    setForm({ ...form, id_instansi: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500"
                >
                  <option value="">Pilih instansi</option>
                  {instansi.map((item) => (
                    <option
                      key={item.id_instansi}
                      value={item.id_instansi}
                    >
                      {item.nama_instansi}
                    </option>
                  ))}
                </select>

                {instansi.length === 0 && (
                  <p className="mt-1 text-xs text-red-500">
                    Data instansi belum tersedia.
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Nama Program
                </label>
                <input
                  required
                  maxLength={150}
                  value={form.nama_program}
                  onChange={(e) =>
                    setForm({ ...form, nama_program: e.target.value })
                  }
                  placeholder="Contoh: Software Engineer Intern"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Deskripsi Pekerjaan
                </label>
                <textarea
                  rows={4}
                  value={form.deskripsi_pekerjaan}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      deskripsi_pekerjaan: e.target.value,
                    })
                  }
                  placeholder="Jelaskan pekerjaan dan tanggung jawab peserta magang..."
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                    Periode Mulai
                  </label>
                  <input
                    type="date"
                    value={form.periode_mulai}
                    onChange={(e) =>
                      setForm({ ...form, periode_mulai: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                    Periode Selesai
                  </label>
                  <input
                    type="date"
                    min={form.periode_mulai || undefined}
                    value={form.periode_selesai}
                    onChange={(e) =>
                      setForm({ ...form, periode_selesai: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Persyaratan
                </label>
                <textarea
                  rows={3}
                  value={form.persyaratan}
                  onChange={(e) =>
                    setForm({ ...form, persyaratan: e.target.value })
                  }
                  placeholder="Tuliskan persyaratan umum peserta magang..."
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Link Rekrutmen
                </label>
                <input
                  type="url"
                  value={form.link_rekrutmen}
                  onChange={(e) =>
                    setForm({ ...form, link_rekrutmen: e.target.value })
                  }
                  placeholder="https://..."
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div className="rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm text-blue-700">
                Program yang dibuat Admin akan langsung berstatus
                <strong> Disetujui</strong> dan
                <strong> Aktif</strong>.
              </div>

              <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Batal
                </button>

                <button
                  type="submit"
                  disabled={saving || instansi.length === 0}
                  className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {saving ? "Menyimpan..." : "Terbitkan Program"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DETAIL AND REVIEW MODAL */}
      {selectedProgram && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/50 p-4">
          <div className="my-auto w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-6 flex items-start justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-800">
                  Detail Program Magang
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  ID Program: {selectedProgram.id_program}
                </p>
              </div>

              <button
                onClick={() => setSelectedProgram(null)}
                className="text-2xl text-slate-400 hover:text-slate-700"
              >
                ×
              </button>
            </div>

            <div className="max-h-[65vh] space-y-5 overflow-y-auto pr-1">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Nama Program
                </p>
                <p className="mt-1 text-lg font-bold text-slate-800">
                  {selectedProgram.nama_program}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs text-slate-400">Instansi</p>
                  <p className="mt-1 font-semibold text-slate-700">
                    {selectedProgram.instansi?.nama_instansi ?? "-"}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs text-slate-400">Sumber Program</p>
                  <p className="mt-1 font-semibold text-slate-700">
                    {selectedProgram.sumber_program}
                  </p>
                </div>
              </div>

              <div>
                <p className="mb-1 text-sm font-semibold text-slate-700">
                  Deskripsi Pekerjaan
                </p>
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-600">
                  {selectedProgram.deskripsi_pekerjaan || "Tidak ada deskripsi."}
                </p>
              </div>

              <div>
                <p className="mb-1 text-sm font-semibold text-slate-700">
                  Periode Magang
                </p>
                <p className="text-sm text-slate-600">
                  {formatDate(selectedProgram.periode_mulai)} sampai{" "}
                  {formatDate(selectedProgram.periode_selesai)}
                </p>
              </div>

              <div>
                <p className="mb-1 text-sm font-semibold text-slate-700">
                  Persyaratan
                </p>
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-600">
                  {selectedProgram.persyaratan || "Tidak ada persyaratan."}
                </p>
              </div>

              {selectedProgram.link_rekrutmen && (
                <div>
                  <p className="mb-1 text-sm font-semibold text-slate-700">
                    Link Rekrutmen
                  </p>
                  <a
                    href={selectedProgram.link_rekrutmen}
                    target="_blank"
                    rel="noreferrer"
                    className="break-all text-sm text-blue-600 hover:underline"
                  >
                    {selectedProgram.link_rekrutmen}
                  </a>
                </div>
              )}

              <div>
                <p className="mb-2 text-sm font-semibold text-slate-700">
                  Status Pengajuan
                </p>
                <span
                  className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${statusStyle(
                    selectedProgram.status_pengajuan
                  )}`}
                >
                  {statusLabel(selectedProgram.status_pengajuan)}
                </span>
              </div>

              {selectedProgram.catatan_admin && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                  <p className="text-sm font-semibold text-amber-800">
                    Catatan Admin
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-sm text-amber-700">
                    {selectedProgram.catatan_admin}
                  </p>
                </div>
              )}

              {selectedProgram.sumber_program === "INSTANSI" &&
                selectedProgram.status_pengajuan === "MENUNGGU" && (
                  <div className="space-y-3 border-t border-slate-200 pt-5">
                    <div>
                      <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                        Catatan Pemeriksaan
                      </label>
                      <textarea
                        rows={3}
                        maxLength={2000}
                        value={reviewNote}
                        onChange={(e) => setReviewNote(e.target.value)}
                        placeholder="Tuliskan alasan penolakan atau catatan untuk instansi..."
                        className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500"
                      />
                    </div>

                    <p className="text-xs text-slate-400">
                      Catatan wajib diisi jika program ditolak.
                    </p>
                  </div>
                )}
            </div>

            <div className="mt-6 flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-between">
              <button
                onClick={() => setSelectedProgram(null)}
                className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                Tutup
              </button>

              {selectedProgram.sumber_program === "INSTANSI" &&
                selectedProgram.status_pengajuan === "MENUNGGU" && (
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <button
                      onClick={() => reviewProgram("DITOLAK")}
                      disabled={reviewing || !reviewNote.trim()}
                      className="rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                    >
                      Tolak Program
                    </button>

                    <button
                      onClick={() => reviewProgram("DISETUJUI")}
                      disabled={reviewing}
                      className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                      {reviewing ? "Memproses..." : "Setujui Program"}
                    </button>
                  </div>
                )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
