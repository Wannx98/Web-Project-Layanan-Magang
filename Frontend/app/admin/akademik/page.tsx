
"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "../../../lib/api";

type MataKuliah = {
  id_mk: number;
  kode_mk: string;
  nama_mk: string;
  sks: number;
  semester: number | null;
  prodi: string;
  status_data: string;
  cpmks_count?: number;
  cpmks?: Cpmk[];
};

type Cpmk = {
  id_cpmk: number;
  id_mk: number;
  id_dosen_pengaju: number | null;
  kode_cpmk: string;
  deskripsi: string;
  status_data: string;
  catatan_admin: string | null;
  mata_kuliah?: MataKuliah;
  dosen_pengaju?: {
    id_dosen: number;
    nama: string;
    nidn: string;
    email: string;
  };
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

type Tab = "mata-kuliah" | "cpmk";

export default function AkademikPage() {
  const [tab, setTab] = useState<Tab>("mata-kuliah");

  const [mataKuliah, setMataKuliah] = useState<MataKuliah[]>([]);
  const [pengajuan, setPengajuan] = useState<Cpmk[]>([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");

  const [selectedMK, setSelectedMK] = useState<MataKuliah | null>(null);
  const [selectedCpmk, setSelectedCpmk] = useState<Cpmk | null>(null);

  const [saving, setSaving] = useState(false);
  const [catatan, setCatatan] = useState("");

  const [editForm, setEditForm] = useState({
    kode_mk: "",
    nama_mk: "",
    sks: 1,
    semester: 1,
    prodi: "",
    status_data: "TERVERIFIKASI",
  });

  const loadMataKuliah = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get<ListResponse<MataKuliah>>(
        "/admin/mata-kuliah"
      );

      setMataKuliah(response.data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal mengambil mata kuliah."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const loadPengajuan = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get<ListResponse<Cpmk>>(
        "/admin/pengajuan-cpmk"
      );

      setPengajuan(response.data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal mengambil pengajuan CPMK."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (tab === "mata-kuliah") {
      loadMataKuliah();
    } else {
      loadPengajuan();
    }
  }, [tab, loadMataKuliah, loadPengajuan]);

  const openMataKuliah = async (item: MataKuliah) => {
    try {
      setError("");

      const response = await api.get<DetailResponse<MataKuliah>>(
        `/admin/mata-kuliah/${item.id_mk}`
      );

      const detail = response.data;

      setSelectedMK(detail);
      setEditForm({
        kode_mk: detail.kode_mk,
        nama_mk: detail.nama_mk,
        sks: detail.sks,
        semester: detail.semester ?? 1,
        prodi: detail.prodi ?? "",
        status_data: detail.status_data ?? "TERVERIFIKASI",
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal mengambil detail mata kuliah."
      );
    }
  };

  const updateMataKuliah = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!selectedMK) return;

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const response = await api.put<{
        message: string;
        data: MataKuliah;
      }>(`/admin/mata-kuliah/${selectedMK.id_mk}`, editForm);

      setSuccess(response.message);
      setSelectedMK(null);
      await loadMataKuliah();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memperbarui mata kuliah."
      );
    } finally {
      setSaving(false);
    }
  };

  const openCpmk = async (item: Cpmk) => {
    try {
      setError("");

      const response = await api.get<DetailResponse<Cpmk>>(
        `/admin/pengajuan-cpmk/${item.id_cpmk}`
      );

      setSelectedCpmk(response.data);
      setCatatan("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal mengambil detail CPMK."
      );
    }
  };

  const reviewCpmk = async (status: "TERVERIFIKASI" | "DITOLAK") => {
    if (!selectedCpmk) return;

    if (!catatan.trim()) {
      setError("Catatan pemeriksaan wajib diisi.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const response = await api.put<{ message: string }>(
        `/admin/pengajuan-cpmk/${selectedCpmk.id_cpmk}/review`,
        {
          status_data: status,
          catatan_admin: catatan,
        }
      );

      setSuccess(response.message);
      setSelectedCpmk(null);
      await loadPengajuan();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memproses pengajuan CPMK."
      );
    } finally {
      setSaving(false);
    }
  };

  const filteredMK = mataKuliah.filter((item) =>
    `${item.kode_mk} ${item.nama_mk} ${item.prodi}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const filteredCpmk = pengajuan.filter((item) =>
    `${item.kode_cpmk} ${item.deskripsi} ${item.mata_kuliah?.nama_mk ?? ""} ${item.dosen_pengaju?.nama ?? ""}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Akademik</h1>
        <p className="mt-1 text-sm text-slate-500">
          Kelola mata kuliah dan verifikasi pengajuan CPMK dari dosen.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          {success}
        </div>
      )}

      <div className="flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-white p-2 shadow-sm">
        <button
          onClick={() => {
            setTab("mata-kuliah");
            setSearch("");
            setError("");
            setSuccess("");
          }}
          className={`rounded-lg px-5 py-2.5 text-sm font-semibold transition ${
            tab === "mata-kuliah"
              ? "bg-blue-600 text-white"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          Mata Kuliah
        </button>

        <button
          onClick={() => {
            setTab("cpmk");
            setSearch("");
            setError("");
            setSuccess("");
          }}
          className={`rounded-lg px-5 py-2.5 text-sm font-semibold transition ${
            tab === "cpmk"
              ? "bg-blue-600 text-white"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          Pengajuan CPMK
          {pengajuan.length > 0 && (
            <span className="ml-2 rounded-full bg-white/20 px-2 py-0.5 text-xs">
              {pengajuan.length}
            </span>
          )}
        </button>
      </div>

      {tab === "mata-kuliah" ? (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-sm text-slate-500">Total Mata Kuliah</p>
              <p className="mt-2 text-3xl font-bold text-slate-800">
                {mataKuliah.length}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-sm text-slate-500">Hasil Pencarian</p>
              <p className="mt-2 text-3xl font-bold text-blue-600">
                {filteredMK.length}
              </p>
            </div>
          </div>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-800">
                  Daftar Mata Kuliah
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Pilih mata kuliah untuk melihat detail dan mengubah datanya.
                </p>
              </div>

              <button
                onClick={loadMataKuliah}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                ↻ Refresh
              </button>
            </div>

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari kode, nama mata kuliah, atau prodi..."
              className="mb-4 w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />

            {loading ? (
              <p className="py-12 text-center text-sm text-slate-500">
                Memuat mata kuliah...
              </p>
            ) : filteredMK.length === 0 ? (
              <p className="py-12 text-center text-sm text-slate-500">
                Tidak ada mata kuliah yang ditemukan.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                      <th className="px-3 py-3">Kode</th>
                      <th className="px-3 py-3">Mata Kuliah</th>
                      <th className="px-3 py-3">SKS</th>
                      <th className="px-3 py-3">Semester</th>
                      <th className="px-3 py-3">CPMK</th>
                      <th className="px-3 py-3">Status</th>
                      <th className="px-3 py-3">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredMK.map((item) => (
                      <tr
                        key={item.id_mk}
                        className="border-b border-slate-100 hover:bg-slate-50"
                      >
                        <td className="px-3 py-4 font-medium text-slate-700">
                          {item.kode_mk}
                        </td>
                        <td className="px-3 py-4">
                          <p className="font-semibold text-slate-800">
                            {item.nama_mk}
                          </p>
                          <p className="mt-1 text-xs text-slate-400">
                            {item.prodi}
                          </p>
                        </td>
                        <td className="px-3 py-4 text-slate-600">
                          {item.sks}
                        </td>
                        <td className="px-3 py-4 text-slate-600">
                          {item.semester ?? "-"}
                        </td>
                        <td className="px-3 py-4 text-slate-600">
                          {item.cpmks_count ?? 0}
                        </td>
                        <td className="px-3 py-4">
                          <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700">
                            {item.status_data}
                          </span>
                        </td>
                        <td className="px-3 py-4">
                          <button
                            onClick={() => openMataKuliah(item)}
                            className="font-semibold text-blue-600 hover:text-blue-800"
                          >
                            Detail / Edit
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-sm text-slate-500">Menunggu Pemeriksaan</p>
              <p className="mt-2 text-3xl font-bold text-amber-600">
                {pengajuan.length}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-sm text-slate-500">Hasil Pencarian</p>
              <p className="mt-2 text-3xl font-bold text-blue-600">
                {filteredCpmk.length}
              </p>
            </div>
          </div>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-800">
                  Pengajuan CPMK dari Dosen
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Periksa pengajuan sebelum CPMK digunakan dalam sistem.
                </p>
              </div>

              <button
                onClick={loadPengajuan}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                ↻ Refresh
              </button>
            </div>

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari kode CPMK, mata kuliah, atau dosen..."
              className="mb-4 w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />

            {loading ? (
              <p className="py-12 text-center text-sm text-slate-500">
                Memuat pengajuan CPMK...
              </p>
            ) : filteredCpmk.length === 0 ? (
              <p className="py-12 text-center text-sm text-slate-500">
                Tidak ada pengajuan CPMK yang menunggu pemeriksaan.
              </p>
            ) : (
              <div className="space-y-3">
                {filteredCpmk.map((item) => (
                  <div
                    key={item.id_cpmk}
                    className="flex flex-col gap-4 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-slate-800">
                          {item.kode_cpmk}
                        </span>
                        <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700">
                          Menunggu
                        </span>
                      </div>

                      <p className="mt-2 font-medium text-slate-700">
                        {item.mata_kuliah?.nama_mk ?? "Mata kuliah tidak tersedia"}
                      </p>

                      <p className="mt-1 text-sm text-slate-500">
                        Pengaju: {item.dosen_pengaju?.nama ?? "Tidak diketahui"}
                      </p>

                      <p className="mt-2 line-clamp-2 text-sm text-slate-500">
                        {item.deskripsi}
                      </p>
                    </div>

                    <button
                      onClick={() => openCpmk(item)}
                      className="shrink-0 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                    >
                      Periksa Pengajuan
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      {selectedMK && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/50 p-4">
          <div className="my-auto w-full max-w-xl rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-5 flex items-start justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-800">
                  Detail Mata Kuliah
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  ID Mata Kuliah: {selectedMK.id_mk}
                </p>
              </div>
              <button
                onClick={() => setSelectedMK(null)}
                className="text-xl text-slate-400 hover:text-slate-700"
              >
                ×
              </button>
            </div>

            <form onSubmit={updateMataKuliah} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Kode Mata Kuliah
                </label>
                <input
                  required
                  maxLength={20}
                  value={editForm.kode_mk}
                  onChange={(e) =>
                    setEditForm({ ...editForm, kode_mk: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Nama Mata Kuliah
                </label>
                <input
                  required
                  maxLength={255}
                  value={editForm.nama_mk}
                  onChange={(e) =>
                    setEditForm({ ...editForm, nama_mk: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    SKS
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={6}
                    required
                    value={editForm.sks}
                    onChange={(e) =>
                      setEditForm({ ...editForm, sks: Number(e.target.value) })
                    }
                    className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Semester
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={8}
                    value={editForm.semester}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        semester: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Program Studi
                </label>
                <input
                  required
                  value={editForm.prodi}
                  onChange={(e) =>
                    setEditForm({ ...editForm, prodi: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Status Data
                </label>
                <select
                  value={editForm.status_data}
                  onChange={(e) =>
                    setEditForm({
                      ...editForm,
                      status_data: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-blue-500"
                >
                  <option value="DRAFT">DRAFT</option>
                  <option value="TERVERIFIKASI">TERVERIFIKASI</option>
                </select>
              </div>

              {selectedMK.cpmks && selectedMK.cpmks.length > 0 && (
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="mb-2 text-sm font-semibold text-slate-700">
                    Daftar CPMK ({selectedMK.cpmks.length})
                  </p>
                  <div className="space-y-2">
                    {selectedMK.cpmks.map((item) => (
                      <div key={item.id_cpmk} className="text-sm">
                        <span className="font-semibold text-slate-700">
                          {item.kode_cpmk}
                        </span>
                        <p className="mt-1 text-slate-500">{item.deskripsi}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedMK(null)}
                  className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {saving ? "Menyimpan..." : "Simpan Perubahan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedCpmk && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/50 p-4">
          <div className="my-auto w-full max-w-xl rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-5 flex items-start justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-800">
                  Pemeriksaan CPMK
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {selectedCpmk.kode_cpmk}
                </p>
              </div>
              <button
                onClick={() => setSelectedCpmk(null)}
                className="text-xl text-slate-400 hover:text-slate-700"
              >
                ×
              </button>
            </div>

            <div className="space-y-4">
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase text-slate-400">
                  Mata Kuliah
                </p>
                <p className="mt-1 font-semibold text-slate-800">
                  {selectedCpmk.mata_kuliah?.nama_mk ?? "-"}
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  {selectedCpmk.mata_kuliah?.kode_mk ?? ""}
                </p>
              </div>

              <div>
                <p className="mb-1 text-sm font-semibold text-slate-700">
                  Dosen Pengaju
                </p>
                <p className="text-sm text-slate-600">
                  {selectedCpmk.dosen_pengaju?.nama ?? "Tidak diketahui"}
                </p>
              </div>

              <div>
                <p className="mb-1 text-sm font-semibold text-slate-700">
                  Deskripsi CPMK
                </p>
                <div className="max-h-48 overflow-y-auto rounded-xl border border-slate-200 p-4 text-sm leading-relaxed text-slate-600">
                  {selectedCpmk.deskripsi}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-700">
                  Catatan Pemeriksaan
                </label>
                <textarea
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                  maxLength={2000}
                  required
                  rows={4}
                  placeholder="Tuliskan alasan persetujuan atau penolakan..."
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
                <p className="mt-1 text-right text-xs text-slate-400">
                  {catatan.length}/2000 karakter
                </p>
              </div>

              <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
                <button
                  onClick={() => reviewCpmk("DITOLAK")}
                  disabled={saving || !catatan.trim()}
                  className="rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                >
                  Tolak Pengajuan
                </button>

                <button
                  onClick={() => reviewCpmk("TERVERIFIKASI")}
                  disabled={saving || !catatan.trim()}
                  className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {saving ? "Memproses..." : "Setujui CPMK"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
