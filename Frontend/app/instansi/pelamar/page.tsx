
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  api,
  getAuthToken,
  removeAuthToken,
} from "../../../lib/api";

type Screening = {
  id_screening: number;
  id_dosen?: number | null;
  id_admin?: number | null;
  id_instansi?: number | null;
  tanggal_screening?: string;
  hasil: string;
  catatan?: string | null;
  dosen?: { nama?: string };
  admin_prodi?: { nama?: string };
  adminProdi?: { nama?: string };
  instansi?: { nama_instansi?: string };
};

type Dokumen = {
  id_dokumen?: number;
  nama_dokumen?: string;
  jenis_dokumen?: string;
  url_file?: string;
  tanggal_upload?: string;
  status_verifikasi?: string;
  dokumen_persyaratan?: {
    nama_dokumen?: string;
  };
  dokumenPersyaratan?: {
    nama_dokumen?: string;
  };
};

type Pelamar = {
  id_pengajuan: number;
  id_mahasiswa: number;
  id_program: number;
  tanggal_pengajuan: string;
  status: string;
  catatan_mahasiswa?: string;

  mahasiswa?: {
    id_mahasiswa?: number;
    nim?: string;
    nama?: string;
    email?: string;
    prodi?: string;
    angkatan?: number;
    dosen_pembimbing?: {
      nama?: string;
    };
    dosenPembimbing?: {
      nama?: string;
    };
  };

  program?: {
    id_program?: number;
    nama_program?: string;
    instansi?: {
      nama_instansi?: string;
    };
    dokumen_persyaratans?: Array<{
      nama_dokumen?: string;
      wajib?: boolean;
    }>;
    dokumenPersyaratans?: Array<{
      nama_dokumen?: string;
      wajib?: boolean;
    }>;
  };

  dokumen_pengajuans?: Dokumen[];
  dokumenPengajuans?: Dokumen[];
  screenings?: Screening[];
};

type ApiResponse<T> = {
  message?: string;
  total?: number;
  data: T;
};

type StatusFilter =
  | "SEMUA"
  | "MENUNGGU"
  | "DITERIMA"
  | "DITOLAK";

function statusLabel(status: string) {
  switch (status) {
    case "DISETUJUI_DOSEN":
      return "Menunggu Keputusan";
    case "DITERIMA_INSTANSI":
      return "Diterima";
    case "DITOLAK_INSTANSI":
      return "Ditolak";
    default:
      return status;
  }
}

function statusClass(status: string) {
  switch (status) {
    case "DISETUJUI_DOSEN":
      return "bg-amber-50 text-amber-700 border-amber-200";
    case "DITERIMA_INSTANSI":
      return "bg-green-50 text-green-700 border-green-200";
    case "DITOLAK_INSTANSI":
      return "bg-red-50 text-red-700 border-red-200";
    default:
      return "bg-gray-100 text-gray-600 border-gray-200";
  }
}

function formatTanggal(value?: string) {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function PelamarPage() {
  const router = useRouter();

  const [pelamar, setPelamar] = useState<Pelamar[]>([]);
  const [selected, setSelected] = useState<Pelamar | null>(null);

  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [reviewLoading, setReviewLoading] = useState(false);

  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] =
    useState<StatusFilter>("SEMUA");
  const [filterProgram, setFilterProgram] = useState("SEMUA");

  const [catatan, setCatatan] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadPelamar = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get<ApiResponse<Pelamar[]>>(
        "/instansi/kandidat"
      );

      setPelamar(response.data ?? []);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Gagal mengambil data pelamar.";

      setError(message);

      if (
        message.toLowerCase().includes("unauthenticated") ||
        message.includes("401")
      ) {
        removeAuthToken();
        router.replace("/login");
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    if (!getAuthToken()) {
      router.replace("/login");
      return;
    }

    loadPelamar();
  }, [loadPelamar, router]);

  const daftarProgram = useMemo(() => {
    const map = new Map<number, string>();

    pelamar.forEach((item) => {
      if (item.program?.id_program) {
        map.set(
          item.program.id_program,
          item.program.nama_program ?? "Program Magang"
        );
      }
    });

    return Array.from(map.entries());
  }, [pelamar]);

  const filteredPelamar = useMemo(() => {
    return pelamar.filter((item) => {
      const nama = item.mahasiswa?.nama ?? "";
      const nim = item.mahasiswa?.nim ?? "";
      const program = item.program?.nama_program ?? "";

      const cocokSearch =
        `${nama} ${nim} ${program}`
          .toLowerCase()
          .includes(search.toLowerCase());

      const cocokStatus =
        filterStatus === "SEMUA" ||
        (filterStatus === "MENUNGGU" &&
          item.status === "DISETUJUI_DOSEN") ||
        (filterStatus === "DITERIMA" &&
          item.status === "DITERIMA_INSTANSI") ||
        (filterStatus === "DITOLAK" &&
          item.status === "DITOLAK_INSTANSI");

      const cocokProgram =
        filterProgram === "SEMUA" ||
        String(item.id_program) === filterProgram;

      return cocokSearch && cocokStatus && cocokProgram;
    });
  }, [pelamar, search, filterStatus, filterProgram]);

  const totalMenunggu = pelamar.filter(
    (item) => item.status === "DISETUJUI_DOSEN"
  ).length;

  const totalDiterima = pelamar.filter(
    (item) => item.status === "DITERIMA_INSTANSI"
  ).length;

  const totalDitolak = pelamar.filter(
    (item) => item.status === "DITOLAK_INSTANSI"
  ).length;

  async function bukaDetail(id: number) {
    try {
      setDetailLoading(true);
      setError("");
      setSuccess("");

      const response = await api.get<ApiResponse<Pelamar>>(
        `/instansi/kandidat/${id}`
      );

      setSelected(response.data);
      setCatatan("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal mengambil detail pelamar."
      );
    } finally {
      setDetailLoading(false);
    }
  }

  async function reviewPelamar(hasil: "DISETUJUI" | "DITOLAK") {
    if (!selected) return;

    if (hasil === "DITOLAK" && !catatan.trim()) {
      setError("Catatan penolakan wajib diisi.");
      return;
    }

    const konfirmasi =
      hasil === "DISETUJUI"
        ? "Yakin ingin menerima pelamar ini?"
        : "Yakin ingin menolak pelamar ini?";

    if (!window.confirm(konfirmasi)) return;

    try {
      setReviewLoading(true);
      setError("");
      setSuccess("");

      await api.put(
        `/instansi/kandidat/${selected.id_pengajuan}/review`,
        {
          hasil,
          catatan: catatan.trim() || null,
        }
      );

      setSuccess(
        hasil === "DISETUJUI"
          ? "Pelamar berhasil diterima."
          : "Pelamar berhasil ditolak."
      );

      setSelected(null);
      setCatatan("");

      await loadPelamar();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal menyimpan keputusan."
      );
    } finally {
      setReviewLoading(false);
    }
  }

  const dokumen =
    selected?.dokumenPengajuans ??
    selected?.dokumen_pengajuans ??
    [];

  const screenings = selected?.screenings ?? [];

  return (
    <div className="min-h-screen space-y-6 bg-[#f3f6fb] p-4 md:p-7">

      {/* HEADER */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            Pelamar Magang
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Kelola pelamar yang telah melewati screening Dosen dan Admin.
          </p>
        </div>

        <button
          onClick={loadPelamar}
          className="rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
        >
          ↻ Refresh Data
        </button>
      </div>

      {/* ALERT */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
          <button
            onClick={() => setError("")}
            className="float-right font-bold"
          >
            ×
          </button>
        </div>
      )}

      {success && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          {success}
          <button
            onClick={() => setSuccess("")}
            className="float-right font-bold"
          >
            ×
          </button>
        </div>
      )}

      {/* STATISTIK */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

        <StatCard
          title="Total Pelamar"
          value={pelamar.length}
          color="blue"
        />

        <StatCard
          title="Menunggu Keputusan"
          value={totalMenunggu}
          color="amber"
        />

        <StatCard
          title="Diterima"
          value={totalDiterima}
          color="green"
        />

        <StatCard
          title="Ditolak"
          value={totalDitolak}
          color="red"
        />

      </div>

      {/* FILTER DAN TABEL */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">

        <div className="border-b border-gray-100 p-5">
          <h2 className="font-bold text-gray-800">
            Daftar Pelamar
          </h2>

          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, NIM, atau program..."
              className="rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
            />

            <select
              value={filterProgram}
              onChange={(e) => setFilterProgram(e.target.value)}
              className="rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
            >
              <option value="SEMUA">Semua Program</option>
              {daftarProgram.map(([id, nama]) => (
                <option key={id} value={String(id)}>
                  {nama}
                </option>
              ))}
            </select>

            <select
              value={filterStatus}
              onChange={(e) =>
                setFilterStatus(e.target.value as StatusFilter)
              }
              className="rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
            >
              <option value="SEMUA">Semua Status</option>
              <option value="MENUNGGU">Menunggu Keputusan</option>
              <option value="DITERIMA">Diterima</option>
              <option value="DITOLAK">Ditolak</option>
            </select>

          </div>
        </div>

        <div className="overflow-x-auto">

          <table className="w-full min-w-[850px] text-left text-sm">

            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-5 py-4">Mahasiswa</th>
                <th className="px-5 py-4">Program</th>
                <th className="px-5 py-4">Tanggal Pengajuan</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4 text-center">Aksi</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">

              {loading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-gray-500">
                    Memuat data pelamar...
                  </td>
                </tr>
              ) : filteredPelamar.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-gray-500">
                    Belum ada pelamar yang sesuai.
                  </td>
                </tr>
              ) : (
                filteredPelamar.map((item) => (
                  <tr
                    key={item.id_pengajuan}
                    className="hover:bg-blue-50/40"
                  >
                    <td className="px-5 py-4">
                      <p className="font-semibold text-gray-800">
                        {item.mahasiswa?.nama ?? "-"}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        {item.mahasiswa?.nim ?? "-"}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        {item.mahasiswa?.prodi ?? "-"}
                      </p>
                    </td>

                    <td className="px-5 py-4 font-medium text-gray-700">
                      {item.program?.nama_program ?? "-"}
                    </td>

                    <td className="px-5 py-4 text-gray-600">
                      {formatTanggal(item.tanggal_pengajuan)}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full border px-3 py-1 text-xs font-semibold ${statusClass(item.status)}`}
                      >
                        {statusLabel(item.status)}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-center">
                      <button
                        onClick={() => bukaDetail(item.id_pengajuan)}
                        disabled={detailLoading}
                        className="rounded-lg bg-[#0b5cb0] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                      >
                        Lihat Detail
                      </button>
                    </td>
                  </tr>
                ))
              )}

            </tbody>
          </table>

        </div>

        <div className="border-t border-gray-100 px-5 py-3 text-xs text-gray-500">
          Menampilkan {filteredPelamar.length} dari {pelamar.length} pelamar
        </div>

      </div>

      {/* MODAL DETAIL */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-3 py-8 md:p-8">

          <div className="w-full max-w-4xl rounded-2xl bg-white shadow-xl">

            {/* MODAL HEADER */}
            <div className="sticky top-0 z-10 flex items-center justify-between rounded-t-2xl border-b border-gray-100 bg-white px-5 py-4">
              <div>
                <h2 className="text-lg font-bold text-gray-800">
                  Detail Pelamar
                </h2>
                <p className="text-xs text-gray-500">
                  Informasi pengajuan dan riwayat pemeriksaan
                </p>
              </div>

              <button
                onClick={() => setSelected(null)}
                className="rounded-lg px-3 py-2 text-xl text-gray-500 hover:bg-gray-100"
              >
                ×
              </button>
            </div>

            <div className="space-y-6 p-5">

              {/* IDENTITAS */}
              <section>
                <SectionTitle title="Informasi Mahasiswa" />

                <div className="mt-3 grid grid-cols-1 gap-3 rounded-xl bg-gray-50 p-4 sm:grid-cols-2">

                  <Info label="Nama Lengkap" value={selected.mahasiswa?.nama} />
                  <Info label="NIM" value={selected.mahasiswa?.nim} />
                  <Info label="Email" value={selected.mahasiswa?.email} />
                  <Info label="Program Studi" value={selected.mahasiswa?.prodi} />
                  <Info label="Angkatan" value={selected.mahasiswa?.angkatan} />
                  <Info
                    label="Dosen Pembimbing"
                    value={
                      selected.mahasiswa?.dosenPembimbing?.nama ??
                      selected.mahasiswa?.dosen_pembimbing?.nama
                    }
                  />

                </div>
              </section>

              {/* PROGRAM */}
              <section>
                <SectionTitle title="Informasi Program Magang" />

                <div className="mt-3 rounded-xl border border-gray-200 p-4">
                  <p className="font-semibold text-gray-800">
                    {selected.program?.nama_program ?? "-"}
                  </p>

                  <p className="mt-2 text-sm text-gray-500">
                    Tanggal Pengajuan: {formatTanggal(selected.tanggal_pengajuan)}
                  </p>

                  <p className="mt-3 text-sm text-gray-700">
                    Status:{" "}
                    <span
                      className={`rounded-full border px-3 py-1 text-xs font-semibold ${statusClass(selected.status)}`}
                    >
                      {statusLabel(selected.status)}
                    </span>
                  </p>
                </div>
              </section>

              {/* CATATAN MAHASISWA */}
              <section>
                <SectionTitle title="Catatan / Motivasi Mahasiswa" />

                <div className="mt-3 rounded-xl bg-gray-50 p-4 text-sm leading-6 text-gray-700">
                  {selected.catatan_mahasiswa || "Tidak ada catatan."}
                </div>
              </section>

              {/* DOKUMEN */}
              <section>
                <SectionTitle title="Dokumen Pengajuan" />

                <div className="mt-3 space-y-2">

                  {dokumen.length === 0 ? (
                    <p className="rounded-lg bg-gray-50 p-4 text-sm text-gray-500">
                      Tidak ada dokumen.
                    </p>
                  ) : (
                    dokumen.map((doc, index) => (
                      <div
                        key={doc.id_dokumen ?? index}
                        className="flex flex-col justify-between gap-3 rounded-lg border border-gray-200 p-3 sm:flex-row sm:items-center"
                      >
                        <div>
                          <p className="text-sm font-semibold text-gray-800">
                            {doc.nama_dokumen ??
                              doc.dokumenPersyaratan?.nama_dokumen ??
                              doc.dokumen_persyaratan?.nama_dokumen ??
                              doc.jenis_dokumen ??
                              `Dokumen ${index + 1}`}
                          </p>

                          <p className="mt-1 text-xs text-gray-500">
                            Upload: {formatTanggal(doc.tanggal_upload)}
                          </p>
                        </div>

                        {doc.url_file ? (
                          <a
                            href={doc.url_file}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="rounded-lg border border-blue-200 px-3 py-2 text-center text-xs font-semibold text-blue-700 hover:bg-blue-50"
                          >
                            Lihat Dokumen ↗
                          </a>
                        ) : (
                          <span className="text-xs text-gray-400">
                            File tidak tersedia
                          </span>
                        )}
                      </div>
                    ))
                  )}

                </div>
              </section>

              {/* RIWAYAT SCREENING */}
              <section>
                <SectionTitle title="Riwayat Screening" />

                <div className="mt-3 space-y-3">

                  {screenings.length === 0 ? (
                    <p className="rounded-lg bg-gray-50 p-4 text-sm text-gray-500">
                      Riwayat screening tidak tersedia.
                    </p>
                  ) : (
                    screenings.map((item) => {
                      const tahap = item.id_instansi
                        ? "Instansi"
                        : item.id_admin
                        ? "Admin"
                        : "Dosen";

                      const pemeriksa = item.id_instansi
                        ? item.instansi?.nama_instansi
                        : item.id_admin
                        ? item.adminProdi?.nama ??
                          item.admin_prodi?.nama
                        : item.dosen?.nama;

                      return (
                        <div
                          key={item.id_screening}
                          className="rounded-xl border border-gray-200 p-4"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <p className="font-semibold text-gray-800">
                                Screening {tahap}
                              </p>
                              <p className="mt-1 text-xs text-gray-500">
                                {pemeriksa || "Pemeriksa"}
                              </p>
                            </div>

                            <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                              item.hasil === "DISETUJUI"
                                ? "border-green-200 bg-green-50 text-green-700"
                                : item.hasil === "DITOLAK"
                                ? "border-red-200 bg-red-50 text-red-700"
                                : "border-amber-200 bg-amber-50 text-amber-700"
                            }`}>
                              {item.hasil}
                            </span>
                          </div>

                          <p className="mt-2 text-xs text-gray-500">
                            Tanggal: {formatTanggal(item.tanggal_screening)}
                          </p>

                          {item.catatan && (
                            <p className="mt-3 rounded-lg bg-gray-50 p-3 text-sm text-gray-700">
                              {item.catatan}
                            </p>
                          )}
                        </div>
                      );
                    })
                  )}

                </div>
              </section>

              {/* KEPUTUSAN INSTANSI */}
              {selected.status === "DISETUJUI_DOSEN" && (
                <section className="rounded-xl border border-blue-100 bg-blue-50/50 p-4">

                  <h3 className="font-bold text-gray-800">
                    Keputusan Instansi
                  </h3>

                  <p className="mt-1 text-xs text-gray-500">
                    Tentukan apakah mahasiswa diterima atau ditolak.
                  </p>

                  <label className="mt-4 block text-sm font-semibold text-gray-700">
                    Catatan Keputusan
                  </label>

                  <textarea
                    value={catatan}
                    onChange={(e) => setCatatan(e.target.value)}
                    rows={4}
                    placeholder="Masukkan catatan. Wajib diisi jika menolak pelamar."
                    className="mt-2 w-full rounded-lg border border-gray-200 bg-white p-3 text-sm outline-none focus:border-blue-500"
                  />

                  <div className="mt-4 flex flex-col justify-end gap-3 sm:flex-row">

                    <button
                      onClick={() => reviewPelamar("DITOLAK")}
                      disabled={reviewLoading}
                      className="rounded-lg border border-red-200 bg-white px-5 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                    >
                      Tolak Pelamar
                    </button>

                    <button
                      onClick={() => reviewPelamar("DISETUJUI")}
                      disabled={reviewLoading}
                      className="rounded-lg bg-green-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-50"
                    >
                      {reviewLoading ? "Menyimpan..." : "Terima Pelamar"}
                    </button>

                  </div>
                </section>
              )}

              {selected.status !== "DISETUJUI_DOSEN" && (
                <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 text-sm text-gray-600">
                  Pelamar ini sudah memiliki keputusan Instansi:{" "}
                  <strong>{statusLabel(selected.status)}</strong>.
                  Keputusan tidak dapat diubah kembali.
                </div>
              )}

            </div>

          </div>
        </div>
      )}

    </div>
  );
}


// ========================================
// KOMPONEN KECIL
// ========================================

function StatCard({
  title,
  value,
  color,
}: {
  title: string;
  value: number;
  color: "blue" | "amber" | "green" | "red";
}) {
  const colors = {
    blue: "bg-blue-50 text-blue-700",
    amber: "bg-amber-50 text-amber-700",
    green: "bg-green-50 text-green-700",
    red: "bg-red-50 text-red-700",
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <p className="text-sm text-gray-500">{title}</p>
      <p className={`mt-3 inline-flex rounded-lg px-3 py-1 text-2xl font-bold ${colors[color]}`}>
        {value}
      </p>
    </div>
  );
}

function SectionTitle({ title }: { title: string }) {
  return (
    <h3 className="border-b border-gray-100 pb-2 text-sm font-bold text-gray-800">
      {title}
    </h3>
  );
}

function Info({
  label,
  value,
}: {
  label: string;
  value?: string | number | null;
}) {
  return (
    <div>
      <p className="text-xs text-gray-500">{label}</p>
      <p className="mt-1 break-words text-sm font-semibold text-gray-800">
        {value ?? "-"}
      </p>
    </div>
  );
}
