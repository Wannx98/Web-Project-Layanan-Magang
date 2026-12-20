
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";

interface Mahasiswa {
  id_mahasiswa: number;
  nim?: string;
  nama?: string;
  email?: string;
  prodi?: string;
  user?: {
    name?: string;
    email?: string;
  };
}

interface Dokumen {
  id_dokumen_mandiri: number;
  nama_dokumen: string;
  jenis_dokumen?: string;
  url_file: string;
  status_verifikasi?: string;
}

interface Screening {
  id_screening_mandiri: number;
  tahap: string;
  hasil: string;
  catatan?: string;
  tanggal_screening?: string;
}

interface Pengajuan {
  id_pengajuan_mandiri: number;
  mahasiswa?: Mahasiswa;
  nama_instansi: string;
  alamat_instansi: string;
  website_instansi?: string;
  email_instansi?: string;
  nama_posisi: string;
  deskripsi_pekerjaan?: string;
  periode_mulai: string;
  periode_selesai: string;
  link_rekrutmen?: string;
  catatan_mahasiswa?: string;
  status: string;
  dokumen?: Dokumen[];
  screening?: Screening[];
  created_at?: string;
}

interface ApiResponse<T> {
  message?: string;
  total?: number;
  data: T;
}

type HasilReview = "DISETUJUI" | "DITOLAK" | "PERLU_REVISI";

const API_STORAGE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api"
).replace(/\/api\/?$/, "");

export default function PengajuanMagangMandiriAdminPage() {
  const router = useRouter();

  const [pengajuan, setPengajuan] = useState<Pengajuan[]>([]);
  const [selected, setSelected] = useState<Pengajuan | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [hasil, setHasil] = useState<HasilReview>("DISETUJUI");
  const [catatan, setCatatan] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const formatTanggal = (tanggal?: string) => {
    if (!tanggal) return "-";

    return new Date(tanggal).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  const getNamaMahasiswa = (item: Pengajuan) => {
    return (
      item.mahasiswa?.nama ||
      item.mahasiswa?.user?.name ||
      "Nama tidak tersedia"
    );
  };

  const getStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      MENUNGGU_VERIFIKASI_ADMIN: "Menunggu Verifikasi",
      PERLU_REVISI_ADMIN: "Perlu Revisi",
      MENUNGGU_SCREENING_DOSEN: "Menunggu Screening Dosen",
      DITOLAK_ADMIN: "Ditolak Admin",
    };

    return labels[status] || status;
  };

  const getErrorMessage = (err: unknown) => {
    if (typeof err === "object" && err !== null && "message" in err) {
      return String((err as { message: unknown }).message);
    }

    return "Terjadi kesalahan. Silakan coba lagi.";
  };

  const fetchPengajuan = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get<ApiResponse<Pengajuan[]>>(
        "/admin/pengajuan-magang-mandiri"
      );

      setPengajuan(response.data || []);
    } catch (err) {
      const message = getErrorMessage(err);
      setError(message);

      if (
        message.toLowerCase().includes("unauthenticated") ||
        message.includes("401")
      ) {
        router.push("/login");
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetchPengajuan();
  }, [fetchPengajuan]);

  const bukaDetail = async (id: number) => {
    setDetailLoading(true);
    setError("");
    setSuccess("");

    try {
      const response = await api.get<ApiResponse<Pengajuan>>(
        `/admin/pengajuan-magang-mandiri/${id}`
      );

      setSelected(response.data);
      setHasil("DISETUJUI");
      setCatatan("");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setDetailLoading(false);
    }
  };

  const kirimReview = async () => {
    if (!selected) return;

    if (hasil !== "DISETUJUI" && !catatan.trim()) {
      setError("Catatan wajib diisi jika pengajuan ditolak atau perlu revisi.");
      return;
    }

    const konfirmasi = window.confirm(
      `Yakin ingin ${
        hasil === "DISETUJUI"
          ? "menyetujui"
          : hasil === "DITOLAK"
          ? "menolak"
          : "meminta revisi"
      } pengajuan ini?`
    );

    if (!konfirmasi) return;

    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const response = await api.put(
        `/admin/pengajuan-magang-mandiri/${selected.id_pengajuan_mandiri}/review`,
        {
          hasil,
          catatan: catatan.trim() || null,
        }
      );

      setSuccess(
        response?.message || "Review pengajuan berhasil disimpan."
      );

      setSelected(null);
      setCatatan("");

      await fetchPengajuan();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const bukaDokumen = (urlFile: string) => {
    const url = `${API_STORAGE_URL}/storage/${urlFile.replace(/^\/+/, "")}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4 text-gray-800 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => router.back()}
            className="mb-4 text-sm font-medium text-gray-500 hover:text-blue-600"
          >
            ← Kembali
          </button>

          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Pengajuan Magang Mandiri
              </h1>
              <p className="mt-1 text-sm text-gray-500">
                Verifikasi pengajuan magang yang diajukan secara mandiri oleh
                mahasiswa.
              </p>
            </div>

            <button
              onClick={fetchPengajuan}
              disabled={loading}
              className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium hover:bg-gray-100 disabled:opacity-50"
            >
              {loading ? "Memuat..." : "↻ Refresh"}
            </button>
          </div>
        </div>

        {/* Summary */}
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Total Menunggu Verifikasi</p>
            <p className="mt-2 text-3xl font-bold text-blue-600">
              {pengajuan.length}
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Perlu Revisi</p>
            <p className="mt-2 text-3xl font-bold text-amber-500">
              {
                pengajuan.filter(
                  (item) => item.status === "PERLU_REVISI_ADMIN"
                ).length
              }
            </p>
          </div>
        </div>

        {/* Alerts */}
        {error && (
          <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
            <button
              onClick={() => setError("")}
              className="ml-3 font-semibold underline"
            >
              Tutup
            </button>
          </div>
        )}

        {success && (
          <div className="mb-5 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            {success}
          </div>
        )}

        {/* Table */}
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="border-b border-gray-200 px-5 py-4">
            <h2 className="font-semibold text-gray-900">
              Daftar Pengajuan Mahasiswa
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Klik tombol detail untuk memeriksa pengajuan.
            </p>
          </div>

          {loading ? (
            <div className="p-10 text-center text-sm text-gray-500">
              Memuat data pengajuan...
            </div>
          ) : pengajuan.length === 0 ? (
            <div className="p-10 text-center">
              <div className="mb-3 text-4xl">📋</div>
              <p className="font-medium text-gray-700">
                Belum ada pengajuan yang perlu diverifikasi.
              </p>
              <p className="mt-1 text-sm text-gray-500">
                Pengajuan baru dari mahasiswa akan muncul di halaman ini.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[800px] text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-5 py-4">Mahasiswa</th>
                    <th className="px-5 py-4">Instansi</th>
                    <th className="px-5 py-4">Posisi</th>
                    <th className="px-5 py-4">Tanggal Pengajuan</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4 text-center">Aksi</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {pengajuan.map((item) => (
                    <tr
                      key={item.id_pengajuan_mandiri}
                      className="hover:bg-gray-50"
                    >
                      <td className="px-5 py-4">
                        <p className="font-semibold text-gray-900">
                          {getNamaMahasiswa(item)}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          NIM: {item.mahasiswa?.nim || "-"}
                        </p>
                      </td>

                      <td className="px-5 py-4 font-medium">
                        {item.nama_instansi}
                      </td>

                      <td className="px-5 py-4">{item.nama_posisi}</td>

                      <td className="px-5 py-4 text-gray-500">
                        {formatTanggal(item.created_at)}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                            item.status === "PERLU_REVISI_ADMIN"
                              ? "bg-amber-100 text-amber-700"
                              : "bg-blue-100 text-blue-700"
                          }`}
                        >
                          {getStatusLabel(item.status)}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-center">
                        <button
                          onClick={() =>
                            bukaDetail(item.id_pengajuan_mandiri)
                          }
                          className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                        >
                          Lihat Detail
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Detail Modal */}
      {(selected || detailLoading) && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-3 sm:p-6">
          <div className="my-auto w-full max-w-3xl rounded-2xl bg-white shadow-xl">
            {detailLoading ? (
              <div className="p-12 text-center text-gray-500">
                Memuat detail pengajuan...
              </div>
            ) : selected ? (
              <>
                <div className="flex items-center justify-between border-b border-gray-200 px-6 py-5">
                  <div>
                    <h2 className="text-lg font-bold text-gray-900">
                      Detail Pengajuan
                    </h2>
                    <p className="mt-1 text-xs text-gray-500">
                      ID Pengajuan: #{selected.id_pengajuan_mandiri}
                    </p>
                  </div>

                  <button
                    onClick={() => setSelected(null)}
                    className="rounded-lg px-3 py-2 text-xl text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                  >
                    ×
                  </button>
                </div>

                <div className="max-h-[65vh] space-y-6 overflow-y-auto p-6">
                  {/* Mahasiswa */}
                  <section>
                    <h3 className="mb-3 font-semibold text-gray-900">
                      Informasi Mahasiswa
                    </h3>
                    <div className="grid gap-3 rounded-xl bg-gray-50 p-4 sm:grid-cols-2">
                      <Info
                        label="Nama Mahasiswa"
                        value={getNamaMahasiswa(selected)}
                      />
                      <Info
                        label="NIM"
                        value={selected.mahasiswa?.nim}
                      />
                      <Info
                        label="Program Studi"
                        value={selected.mahasiswa?.prodi}
                      />
                      <Info
                        label="Email"
                        value={
                          selected.mahasiswa?.email ||
                          selected.mahasiswa?.user?.email
                        }
                      />
                    </div>
                  </section>

                  {/* Instansi */}
                  <section>
                    <h3 className="mb-3 font-semibold text-gray-900">
                      Informasi Instansi
                    </h3>
                    <div className="grid gap-3 rounded-xl bg-gray-50 p-4 sm:grid-cols-2">
                      <Info
                        label="Nama Instansi"
                        value={selected.nama_instansi}
                      />
                      <Info
                        label="Email Instansi"
                        value={selected.email_instansi}
                      />
                      <Info
                        label="Alamat"
                        value={selected.alamat_instansi}
                      />
                      <Info
                        label="Website"
                        value={selected.website_instansi}
                      />
                    </div>
                  </section>

                  {/* Posisi */}
                  <section>
                    <h3 className="mb-3 font-semibold text-gray-900">
                      Informasi Posisi Magang
                    </h3>
                    <div className="space-y-3 rounded-xl bg-gray-50 p-4">
                      <Info
                        label="Posisi"
                        value={selected.nama_posisi}
                      />
                      <div className="grid gap-3 sm:grid-cols-2">
                        <Info
                          label="Periode Mulai"
                          value={formatTanggal(selected.periode_mulai)}
                        />
                        <Info
                          label="Periode Selesai"
                          value={formatTanggal(selected.periode_selesai)}
                        />
                      </div>
                      <Info
                        label="Deskripsi Pekerjaan"
                        value={selected.deskripsi_pekerjaan}
                      />
                      <Info
                        label="Link Rekrutmen"
                        value={selected.link_rekrutmen}
                      />
                      <Info
                        label="Catatan Mahasiswa"
                        value={selected.catatan_mahasiswa}
                      />
                    </div>
                  </section>

                  {/* Dokumen */}
                  <section>
                    <h3 className="mb-3 font-semibold text-gray-900">
                      Dokumen Persyaratan
                    </h3>

                    {!selected.dokumen?.length ? (
                      <p className="rounded-lg bg-gray-50 p-4 text-sm text-gray-500">
                        Tidak ada dokumen yang diunggah.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {selected.dokumen.map((dokumen) => (
                          <div
                            key={dokumen.id_dokumen_mandiri}
                            className="flex flex-col justify-between gap-3 rounded-lg border border-gray-200 p-4 sm:flex-row sm:items-center"
                          >
                            <div>
                              <p className="font-medium text-gray-800">
                                {dokumen.nama_dokumen}
                              </p>
                              <p className="mt-1 text-xs text-gray-500">
                                {dokumen.jenis_dokumen || "Dokumen"} ·{" "}
                                {dokumen.status_verifikasi || "MENUNGGU"}
                              </p>
                            </div>

                            <button
                              onClick={() => bukaDokumen(dokumen.url_file)}
                              className="rounded-lg border border-blue-200 px-4 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50"
                            >
                              Buka Dokumen ↗
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>

                  {/* Riwayat */}
                  {selected.screening && selected.screening.length > 0 && (
                    <section>
                      <h3 className="mb-3 font-semibold text-gray-900">
                        Riwayat Screening
                      </h3>
                      <div className="space-y-2">
                        {selected.screening.map((item) => (
                          <div
                            key={item.id_screening_mandiri}
                            className="rounded-lg border border-gray-200 p-4"
                          >
                            <div className="flex flex-wrap justify-between gap-2">
                              <span className="font-semibold text-gray-800">
                                Tahap {item.tahap}
                              </span>
                              <span className="text-xs text-gray-500">
                                {formatTanggal(item.tanggal_screening)}
                              </span>
                            </div>
                            <p className="mt-2 text-sm">
                              Hasil: {item.hasil}
                            </p>
                            {item.catatan && (
                              <p className="mt-1 text-sm text-gray-500">
                                Catatan: {item.catatan}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </section>
                  )}

                  {/* Review */}
                  <section className="border-t border-gray-200 pt-5">
                    <h3 className="mb-3 font-semibold text-gray-900">
                      Keputusan Verifikasi Admin
                    </h3>

                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      Hasil Verifikasi
                    </label>

                    <div className="grid gap-2 sm:grid-cols-3">
                      <ReviewOption
                        active={hasil === "DISETUJUI"}
                        color="green"
                        onClick={() => setHasil("DISETUJUI")}
                        title="Setujui"
                        description="Lanjut ke Dosen"
                      />
                      <ReviewOption
                        active={hasil === "DITOLAK"}
                        color="red"
                        onClick={() => setHasil("DITOLAK")}
                        title="Tolak"
                        description="Pengajuan ditolak"
                      />
                      <ReviewOption
                        active={hasil === "PERLU_REVISI"}
                        color="amber"
                        onClick={() => setHasil("PERLU_REVISI")}
                        title="Perlu Revisi"
                        description="Kembalikan ke mahasiswa"
                      />
                    </div>

                    <label className="mb-2 mt-5 block text-sm font-medium text-gray-700">
                      Catatan Admin{" "}
                      {hasil !== "DISETUJUI" && (
                        <span className="text-red-500">*</span>
                      )}
                    </label>

                    <textarea
                      value={catatan}
                      onChange={(e) => setCatatan(e.target.value)}
                      rows={4}
                      placeholder="Masukkan catatan atau alasan keputusan..."
                      className="w-full rounded-lg border border-gray-300 p-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    />
                  </section>
                </div>

                <div className="flex flex-col-reverse justify-end gap-3 border-t border-gray-200 px-6 py-4 sm:flex-row">
                  <button
                    onClick={() => setSelected(null)}
                    disabled={submitting}
                    className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
                  >
                    Batal
                  </button>

                  <button
                    onClick={kirimReview}
                    disabled={submitting}
                    className={`rounded-lg px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50 ${
                      hasil === "DISETUJUI"
                        ? "bg-green-600 hover:bg-green-700"
                        : hasil === "DITOLAK"
                        ? "bg-red-600 hover:bg-red-700"
                        : "bg-amber-500 hover:bg-amber-600"
                    }`}
                  >
                    {submitting ? "Menyimpan..." : "Kirim Keputusan"}
                  </button>
                </div>
              </>
            ) : null}
          </div>
        </div>
      )}
    </div>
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
      <p className="text-xs font-medium text-gray-500">{label}</p>
      <p className="mt-1 whitespace-pre-wrap break-words text-sm text-gray-800">
        {value || "-"}
      </p>
    </div>
  );
}

function ReviewOption({
  active,
  color,
  onClick,
  title,
  description,
}: {
  active: boolean;
  color: "green" | "red" | "amber";
  onClick: () => void;
  title: string;
  description: string;
}) {
  const styles = {
    green: active
      ? "border-green-500 bg-green-50 text-green-800 ring-1 ring-green-500"
      : "border-gray-200 hover:border-green-300",
    red: active
      ? "border-red-500 bg-red-50 text-red-800 ring-1 ring-red-500"
      : "border-gray-200 hover:border-red-300",
    amber: active
      ? "border-amber-500 bg-amber-50 text-amber-800 ring-1 ring-amber-500"
      : "border-gray-200 hover:border-amber-300",
  };

  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-lg border p-3 text-left transition ${styles[color]}`}
    >
      <p className="text-sm font-semibold">{title}</p>
      <p className="mt-1 text-xs opacity-75">{description}</p>
    </button>
  );
}
