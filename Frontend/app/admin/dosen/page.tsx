
"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "../../../lib/api";

type Dosen = {
  id_dosen: number;
  nama: string;
  nidn: string;
  email: string;
};

type ApiResponse<T> = {
  message: string;
  total: number;
  data: T[];
};

export default function DosenPage() {
  const [dosen, setDosen] = useState<Dosen[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");

  const [form, setForm] = useState({
    nama: "",
    nidn: "",
    email: "",
    password: "",
  });

  const loadDosen = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get<ApiResponse<Dosen>>("/admin/dosen");
      setDosen(response.data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal mengambil daftar dosen."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDosen();
  }, [loadDosen]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const createDosen = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const response = await api.post<{ message: string }>(
        "/admin/create-dosen",
        form
      );

      setSuccess(response.message);
      setForm({
        nama: "",
        nidn: "",
        email: "",
        password: "",
      });

      await loadDosen();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal membuat akun dosen."
      );
    } finally {
      setSaving(false);
    }
  };

  const filteredDosen = dosen.filter((item) =>
    `${item.nama} ${item.nidn} ${item.email}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">
          Manajemen Dosen
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Kelola data dan akun dosen pembimbing magang.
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Total Dosen</p>
          <p className="mt-2 text-3xl font-bold text-slate-800">
            {dosen.length}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Hasil Pencarian</p>
          <p className="mt-2 text-3xl font-bold text-blue-600">
            {filteredDosen.length}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_1.4fr]">
        <section className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-5">
            <h2 className="text-lg font-bold text-slate-800">
              Tambah Dosen
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Buat akun baru untuk dosen pembimbing.
            </p>
          </div>

          <form onSubmit={createDosen} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Nama Lengkap
              </label>
              <input
                name="nama"
                value={form.nama}
                onChange={handleChange}
                required
                maxLength={150}
                placeholder="Masukkan nama dosen"
                className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                NIDN
              </label>
              <input
                name="nidn"
                value={form.nidn}
                onChange={handleChange}
                required
                maxLength={20}
                placeholder="Masukkan NIDN"
                className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Email
              </label>
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                required
                maxLength={150}
                placeholder="dosen@uinjkt.ac.id"
                className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Password Awal
              </label>
              <input
                type="password"
                name="password"
                value={form.password}
                onChange={handleChange}
                required
                minLength={8}
                placeholder="Minimal 8 karakter"
                className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? "Membuat Akun..." : "+ Buat Akun Dosen"}
            </button>
          </form>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-800">
                Daftar Dosen
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Data dosen yang terdaftar di sistem.
              </p>
            </div>

            <button
              type="button"
              onClick={loadDosen}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
            >
              ↻ Refresh
            </button>
          </div>

          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama, NIDN, atau email..."
            className="mb-4 w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />

          {loading ? (
            <div className="py-12 text-center text-sm text-slate-500">
              Memuat daftar dosen...
            </div>
          ) : filteredDosen.length === 0 ? (
            <div className="rounded-xl bg-slate-50 py-12 text-center">
              <p className="font-medium text-slate-600">
                Belum ada data dosen.
              </p>
              <p className="mt-1 text-sm text-slate-400">
                Coba ubah kata kunci pencarian atau tambahkan dosen baru.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <th className="px-3 py-3 font-semibold">Nama Dosen</th>
                    <th className="px-3 py-3 font-semibold">NIDN</th>
                    <th className="px-3 py-3 font-semibold">Email</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredDosen.map((item) => (
                    <tr
                      key={item.id_dosen}
                      className="border-b border-slate-100 transition hover:bg-slate-50"
                    >
                      <td className="px-3 py-4">
                        <p className="font-semibold text-slate-800">
                          {item.nama}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          ID: {item.id_dosen}
                        </p>
                      </td>
                      <td className="px-3 py-4 text-slate-600">
                        {item.nidn}
                      </td>
                      <td className="px-3 py-4 text-slate-600">
                        {item.email}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
