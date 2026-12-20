
"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "../../../lib/api";

type Dosen = {
  id_dosen: number;
  nama: string;
  nidn: string;
  email: string;
};

type Mahasiswa = {
  id_mahasiswa: number;
  nim: string;
  nama: string;
  email: string;
  prodi: string;
  angkatan: number | string;
  id_dosen_pembimbing: number | null;
  dosen_pembimbing: Dosen | null;
};

type ApiResponse<T> = {
  message: string;
  total: number;
  data: T[];
};

export default function AdminMahasiswaPage() {
  const [mahasiswa, setMahasiswa] = useState<Mahasiswa[]>([]);
  const [dosen, setDosen] = useState<Dosen[]>([]);
  const [selected, setSelected] = useState<Mahasiswa | null>(null);
  const [selectedDosen, setSelectedDosen] = useState("");
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadData() {
    try {
      setLoading(true);
      setError("");

      const [mhsResponse, dosenResponse] = await Promise.all([
        api.get<ApiResponse<Mahasiswa>>("/admin/mahasiswa-dpa"),
        api.get<ApiResponse<Dosen>>("/admin/dosen"),
      ]);

      setMahasiswa(mhsResponse.data ?? []);
      setDosen(dosenResponse.data ?? []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal mengambil data."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  function openDetail(item: Mahasiswa) {
    setSelected(item);
    setSelectedDosen(
      item.id_dosen_pembimbing
        ? String(item.id_dosen_pembimbing)
        : ""
    );
    setError("");
    setSuccess("");
  }

  async function assignDpa() {
    if (!selected || !selectedDosen) {
      setError("Pilih dosen pembimbing terlebih dahulu.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await api.put("/admin/assign-dosen-pembimbing", {
        id_mahasiswa: selected.id_mahasiswa,
        id_dosen: Number(selectedDosen),
      });

      const dosenTerpilih =
        dosen.find(
          (item) => item.id_dosen === Number(selectedDosen)
        ) ?? null;

      setMahasiswa((prev) =>
        prev.map((item) =>
          item.id_mahasiswa === selected.id_mahasiswa
            ? {
                ...item,
                id_dosen_pembimbing: Number(selectedDosen),
                dosen_pembimbing: dosenTerpilih,
              }
            : item
        )
      );

      setSelected({
        ...selected,
        id_dosen_pembimbing: Number(selectedDosen),
        dosen_pembimbing: dosenTerpilih,
      });

      setSuccess("Dosen pembimbing berhasil ditetapkan!");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menetapkan DPA."
      );
    } finally {
      setSaving(false);
    }
  }

  const filteredMahasiswa = useMemo(() => {
    const keyword = search.toLowerCase().trim();

    if (!keyword) return mahasiswa;

    return mahasiswa.filter((item) =>
      [
        item.nama,
        item.nim,
        item.email,
        item.prodi,
        String(item.angkatan),
        item.dosen_pembimbing?.nama ?? "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(keyword)
    );
  }, [mahasiswa, search]);

  const totalDenganDpa = mahasiswa.filter(
    (item) => item.dosen_pembimbing
  ).length;

  const totalTanpaDpa = mahasiswa.length - totalDenganDpa;

  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-6">
      <div>
        <div className="mb-1 text-xs text-[#64748b]">
          Dashboard / Mahasiswa & DPA
        </div>

        <h1 className="text-[22px] font-bold text-[#0f172a]">
          Mahasiswa & DPA
        </h1>

        <p className="mt-1 text-xs text-[#64748b]">
          Kelola data mahasiswa dan penetapan dosen pembimbing akademik.
        </p>
      </div>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard title="Total Mahasiswa" value={mahasiswa.length} />
        <StatCard title="Sudah Memiliki DPA" value={totalDenganDpa} color="green" />
        <StatCard title="Belum Memiliki DPA" value={totalTanpaDpa} color="amber" />
      </section>

      <section className="overflow-hidden rounded-xl border border-[#e5eaf1] bg-white">
        <div className="flex flex-col gap-3 border-b border-[#e5eaf1] p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-bold text-[#0f172a]">
              Daftar Mahasiswa
            </h2>
            <p className="mt-1 text-xs text-[#64748b]">
              Klik mahasiswa untuk melihat detail dan mengatur DPA.
            </p>
          </div>

          <button
            onClick={loadData}
            disabled={loading}
            className="rounded-lg border border-[#dbe3ed] px-4 py-2 text-xs font-semibold text-[#334155] hover:bg-[#f8fafc] disabled:opacity-50"
          >
            ↻ Refresh Data
          </button>
        </div>

        <div className="border-b border-[#e5eaf1] p-4">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama, NIM, prodi, atau dosen..."
            className="w-full rounded-lg border border-[#dbe3ed] px-4 py-3 text-xs outline-none focus:border-[#0f6fd1] sm:max-w-md"
          />
        </div>

        {error && !selected && (
          <p className="m-4 rounded-lg bg-red-50 p-3 text-xs text-red-700">
            {error}
          </p>
        )}

        {loading ? (
          <div className="p-10 text-center text-xs text-[#64748b]">
            Mengambil data...
          </div>
        ) : !error && filteredMahasiswa.length === 0 ? (
          <div className="p-10 text-center text-xs text-[#64748b]">
            Data mahasiswa tidak ditemukan.
          </div>
        ) : !error ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead className="bg-[#f8fafc]">
                <tr className="text-[11px] font-semibold uppercase text-[#64748b]">
                  <th className="px-5 py-4">Mahasiswa</th>
                  <th className="px-5 py-4">NIM</th>
                  <th className="px-5 py-4">Program Studi</th>
                  <th className="px-5 py-4">Angkatan</th>
                  <th className="px-5 py-4">Dosen Pembimbing</th>
                  <th className="px-5 py-4">Status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#edf1f5]">
                {filteredMahasiswa.map((item) => (
                  <tr
                    key={item.id_mahasiswa}
                    onClick={() => openDetail(item)}
                    className="cursor-pointer text-xs text-[#334155] transition hover:bg-[#f1f7ff]"
                  >
                    <td className="px-5 py-4">
                      <p className="font-semibold text-[#0f172a]">
                        {item.nama}
                      </p>
                      <p className="mt-1 text-[11px] text-[#94a3b8]">
                        {item.email}
                      </p>
                    </td>

                    <td className="px-5 py-4">{item.nim}</td>
                    <td className="px-5 py-4">{item.prodi}</td>
                    <td className="px-5 py-4">{item.angkatan}</td>

                    <td className="px-5 py-4">
                      {item.dosen_pembimbing?.nama ?? "Belum ditetapkan"}
                    </td>

                    <td className="px-5 py-4">
                      <StatusBadge assigned={!!item.dosen_pembimbing} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}

        <div className="border-t border-[#e5eaf1] px-5 py-4 text-[11px] text-[#64748b]">
          Menampilkan {filteredMahasiswa.length} dari {mahasiswa.length} mahasiswa
        </div>
      </section>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold text-[#0f6fd1]">
                  DETAIL MAHASISWA
                </p>
                <h2 className="mt-1 text-lg font-bold text-[#0f172a]">
                  {selected.nama}
                </h2>
                <p className="mt-1 text-xs text-[#64748b]">
                  {selected.nim}
                </p>
              </div>

              <button
                onClick={() => setSelected(null)}
                className="rounded-lg px-3 py-1 text-lg text-[#64748b] hover:bg-[#f1f5f9]"
              >
                ×
              </button>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-4 rounded-xl bg-[#f8fafc] p-4">
              <Detail label="Email" value={selected.email} />
              <Detail label="Program Studi" value={selected.prodi} />
              <Detail label="Angkatan" value={String(selected.angkatan)} />
              <Detail
                label="DPA Saat Ini"
                value={selected.dosen_pembimbing?.nama ?? "Belum ada"}
              />
            </div>

            <div className="mt-6">
              <label className="mb-2 block text-xs font-semibold text-[#334155]">
                Pilih Dosen Pembimbing Akademik
              </label>

              <select
                value={selectedDosen}
                onChange={(e) => setSelectedDosen(e.target.value)}
                className="w-full rounded-lg border border-[#dbe3ed] bg-white px-4 py-3 text-xs outline-none focus:border-[#0f6fd1]"
              >
                <option value="">-- Pilih dosen --</option>
                {dosen.map((item) => (
                  <option key={item.id_dosen} value={item.id_dosen}>
                    {item.nama} — {item.nidn}
                  </option>
                ))}
              </select>

              {dosen.length === 0 && (
                <p className="mt-2 text-[11px] text-amber-600">
                  Belum ada data dosen. Tambahkan akun dosen terlebih dahulu.
                </p>
              )}
            </div>

            {error && (
              <p className="mt-4 rounded-lg bg-red-50 p-3 text-xs text-red-700">
                {error}
              </p>
            )}

            {success && (
              <p className="mt-4 rounded-lg bg-emerald-50 p-3 text-xs text-emerald-700">
                {success}
              </p>
            )}

            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                onClick={() => setSelected(null)}
                className="rounded-lg border border-[#dbe3ed] px-4 py-3 text-xs font-semibold text-[#475569] hover:bg-[#f8fafc]"
              >
                Tutup
              </button>

              <button
                onClick={assignDpa}
                disabled={saving || !selectedDosen}
                className="rounded-lg bg-[#0f6fd1] px-5 py-3 text-xs font-semibold text-white hover:bg-[#0b5eb5] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? "Menyimpan..." : "Tetapkan DPA"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({
  title,
  value,
  color = "blue",
}: {
  title: string;
  value: number;
  color?: "blue" | "green" | "amber";
}) {
  const colors = {
    blue: "text-[#0f172a]",
    green: "text-emerald-600",
    amber: "text-amber-600",
  };

  return (
    <div className="rounded-xl border border-[#e5eaf1] bg-white p-5">
      <p className="text-xs text-[#64748b]">{title}</p>
      <p className={`mt-2 text-2xl font-bold ${colors[color]}`}>{value}</p>
    </div>
  );
}

function StatusBadge({ assigned }: { assigned: boolean }) {
  return assigned ? (
    <span className="rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-semibold text-emerald-700">
      Sudah Ada DPA
    </span>
  ) : (
    <span className="rounded-full bg-amber-50 px-3 py-1 text-[10px] font-semibold text-amber-700">
      Belum Ada DPA
    </span>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="text-[10px] text-[#94a3b8]">{label}</p>
      <p className="mt-1 break-words text-xs font-semibold text-[#334155]">
        {value}
      </p>
    </div>
  );
}
