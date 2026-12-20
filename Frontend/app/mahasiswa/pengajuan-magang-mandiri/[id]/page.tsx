
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  api,
  getAuthToken,
  removeAuthToken,
} from "../../../../lib/api";

interface Dokumen {
  id_dokumen_mandiri: number;
  nama_dokumen: string;
  jenis_dokumen: string | null;
  url_file: string;
  tanggal_upload: string;
  status_verifikasi: string;
  catatan_verifikasi: string | null;
}

interface Screening {
  id_screening_mandiri: number;
  tahap: string;
  hasil: string;
  catatan: string | null;
  tanggal_screening: string;
  admin?: {
    id_admin: number;
  } | null;
  dosen?: {
    id_dosen: number;
    nama?: string;
  } | null;
}

interface Pengajuan {
  id_pengajuan_mandiri: number;
  nama_instansi: string;
  alamat_instansi: string;
  website_instansi: string | null;
  email_instansi: string | null;
  nama_posisi: string;
  deskripsi_pekerjaan: string | null;
  periode_mulai: string;
  periode_selesai: string;
  link_rekrutmen: string | null;
  catatan_mahasiswa: string | null;
  id_dosen: number | null;
  status: string;
  created_at: string;
  dokumen: Dokumen[];
  screening: Screening[];
  dosen?: {
    id_dosen: number;
    nama?: string;
  } | null;
}

interface DetailResponse {
  success: boolean;
  data: Pengajuan;
}

const statusLabel: Record<string, string> = {
  MENUNGGU_VERIFIKASI_ADMIN: "Menunggu Verifikasi Admin",
  DISETUJUI_ADMIN: "Disetujui Admin",
  DITOLAK_ADMIN: "Ditolak Admin",
  PERLU_REVISI_ADMIN: "Perlu Revisi Admin",
  MENUNGGU_SCREENING_DOSEN: "Menunggu Screening Dosen",
  DISETUJUI_DOSEN: "Disetujui Dosen",
  DITOLAK_DOSEN: "Ditolak Dosen",
  PERLU_REVISI_DOSEN: "Perlu Revisi Dosen",
};

function formatDate(date: string) {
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

function formatDateTime(date: string) {
  return new Date(date).toLocaleString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getStatusStyle(status: string) {
  if (status.includes("DITOLAK")) {
    return "border-red-200 bg-red-50 text-red-700";
  }

  if (status.includes("REVISI")) {
    return "border-orange-200 bg-orange-50 text-orange-700";
  }

  if (status.includes("DISETUJUI")) {
    return "border-green-200 bg-green-50 text-green-700";
  }

  return "border-amber-200 bg-amber-50 text-amber-700";
}

export default function DetailPengajuanMandiriPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;

  const [data, setData] = useState<Pengajuan | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadDetail() {
      if (!getAuthToken()) {
        router.replace("/login");
        return;
      }

      try {
        const response = await api.get<DetailResponse>(
          `/mahasiswa/pengajuan-magang-mandiri/${id}`
        );

        setData(response.data);
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Gagal mengambil detail pengajuan.";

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

    if (id) loadDetail();
  }, [id, router]);

  async function handleLogout() {
    try {
      await api.post("/logout");
    } catch {
      // Token tetap dihapus jika logout gagal.
    } finally {
      removeAuthToken();
      router.replace("/login");
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f3f6fb]">
        <p className="text-sm text-slate-500">
          Memuat detail pengajuan...
        </p>
      </main>
    );
  }

  if (error || !data) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#f3f6fb]">
        <p className="text-sm text-red-600">
          {error || "Pengajuan tidak ditemukan."}
        </p>
        <button
          onClick={() =>
            router.push("/mahasiswa/pengajuan-magang-mandiri")
          }
          className="rounded-lg bg-[#0f6fd1] px-5 py-2.5 text-xs font-semibold text-white"
        >
          Kembali
        </button>
      </main>
    );
  }

  const screenings = [...(data.screening || [])].sort(
    (a, b) =>
      new Date(a.tanggal_screening).getTime() -
      new Date(b.tanggal_screening).getTime()
  );

  return (
    <div className="min-h-screen bg-[#f3f6fb] font-sans text-[#1e293b]">
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#e5eaf1] bg-white px-5 md:px-8">
        <div>
          <h1 className="text-[15px] font-bold tracking-wide text-[#0b477f]">
            SIMAGANG
          </h1>
          <p className="text-[10px] text-slate-500">
            Sistem Informasi Layanan Magang
          </p>
        </div>

        <button
          onClick={handleLogout}
          className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
        >
          Keluar
        </button>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-7 md:px-7">
        <button
          onClick={() =>
            router.push("/mahasiswa/pengajuan-magang-mandiri")
          }
          className="text-xs font-semibold text-[#0b5cb0] hover:underline"
        >
          ← Kembali ke Pengajuan Magang Mandiri
        </button>

        <section>
          <p className="text-[11px] text-slate-500">
            Layanan Mahasiswa / Magang Mandiri / Detail
          </p>

          <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-slate-900 md:text-2xl">
                Detail Pengajuan Magang Mandiri
              </h2>
              <p className="mt-2 text-xs text-slate-500">
                Nomor pengajuan: MM-
                {String(data.id_pengajuan_mandiri).padStart(6, "0")}
              </p>
            </div>

            <span
              className={`rounded-full border px-3 py-2 text-[10px] font-semibold ${getStatusStyle(
                data.status
              )}`}
            >
              {statusLabel[data.status] ||
                data.status.replaceAll("_", " ")}
            </span>
          </div>
        </section>

        <section className="rounded-xl border border-[#e5eaf1] bg-white p-5 shadow-sm">
          <h3 className="border-b border-slate-100 pb-3 text-sm font-bold">
            Informasi Instansi
          </h3>

          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <Info label="Nama Instansi" value={data.nama_instansi} />
            <Info label="Email Instansi" value={data.email_instansi} />
            <Info label="Website" value={data.website_instansi} />
            <Info label="Alamat" value={data.alamat_instansi} />
          </div>
        </section>

        <section className="rounded-xl border border-[#e5eaf1] bg-white p-5 shadow-sm">
          <h3 className="border-b border-slate-100 pb-3 text-sm font-bold">
            Informasi Posisi Magang
          </h3>

          <div className="mt-5 space-y-5">
            <Info label="Nama Posisi" value={data.nama_posisi} />

            <Info
              label="Deskripsi Pekerjaan"
              value={data.deskripsi_pekerjaan}
            />

            <div className="grid gap-5 sm:grid-cols-2">
              <Info
                label="Periode Mulai"
                value={formatDate(data.periode_mulai)}
              />
              <Info
                label="Periode Selesai"
                value={formatDate(data.periode_selesai)}
              />
            </div>

            <Info
              label="Link Rekrutmen"
              value={data.link_rekrutmen}
            />

            <Info
              label="Dosen Pembimbing"
              value={
                data.dosen?.nama ||
                (data.id_dosen
                  ? `Dosen #${data.id_dosen}`
                  : "Belum ditentukan")
              }
            />
          </div>
        </section>

        <section className="rounded-xl border border-[#e5eaf1] bg-white p-5 shadow-sm">
          <h3 className="border-b border-slate-100 pb-3 text-sm font-bold">
            Dokumen Pengajuan
          </h3>

          {data.dokumen.length === 0 ? (
            <p className="mt-4 text-xs text-slate-500">
              Belum ada dokumen.
            </p>
          ) : (
            <div className="mt-4 divide-y divide-slate-100">
              {data.dokumen.map((dokumen) => (
                <div
                  key={dokumen.id_dokumen_mandiri}
                  className="flex flex-wrap items-center justify-between gap-3 py-4 first:pt-0"
                >
                  <div>
                    <p className="text-xs font-semibold text-slate-800">
                      {dokumen.nama_dokumen}
                    </p>
                    <p className="mt-1 text-[10px] text-slate-500">
                      {dokumen.jenis_dokumen || "Dokumen pendukung"}
                    </p>
                    <p className="mt-1 text-[10px] text-slate-400">
                      Diunggah: {formatDate(dokumen.tanggal_upload)}
                    </p>
                    {dokumen.catatan_verifikasi && (
                      <p className="mt-2 text-xs text-orange-700">
                        Catatan: {dokumen.catatan_verifikasi}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-semibold text-amber-700">
                      {dokumen.status_verifikasi.replaceAll("_", " ")}
                    </span>

                    <a
                      href={`${process.env.NEXT_PUBLIC_API_URL}/storage/${dokumen.url_file}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-semibold text-[#0f6fd1] hover:underline"
                    >
                      Lihat PDF
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-[#e5eaf1] bg-white p-5 shadow-sm">
          <h3 className="border-b border-slate-100 pb-3 text-sm font-bold">
            Riwayat Verifikasi dan Screening
          </h3>

          {screenings.length === 0 ? (
            <div className="mt-4 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
              <p className="text-xs text-slate-500">
                Belum ada proses verifikasi atau screening.
              </p>
              <p className="mt-1 text-[10px] text-slate-400">
                Pengajuan akan diperiksa sesuai tahapan yang berlaku.
              </p>
            </div>
          ) : (
            <div className="mt-5 space-y-5">
              {screenings.map((item) => (
                <div
                  key={item.id_screening_mandiri}
                  className="flex gap-3"
                >
                  <div
                    className={`mt-1 h-3 w-3 shrink-0 rounded-full ${
                      item.hasil === "DISETUJUI"
                        ? "bg-green-600"
                        : item.hasil === "DITOLAK"
                          ? "bg-red-500"
                          : "bg-orange-500"
                    }`}
                  />

                  <div className="min-w-0 flex-1 border-b border-slate-100 pb-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-bold text-slate-800">
                        {item.tahap === "ADMIN"
                          ? "Verifikasi Admin"
                          : "Screening Dosen"}
                      </p>

                      <span className="text-[10px] text-slate-400">
                        {formatDateTime(item.tanggal_screening)}
                      </span>
                    </div>

                    <p className="mt-2 text-[11px] font-semibold text-slate-600">
                      {item.hasil.replaceAll("_", " ")}
                    </p>

                    <p className="mt-1 text-xs leading-5 text-slate-600">
                      {item.catatan || "Tidak ada catatan pemeriksaan."}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {data.catatan_mahasiswa && (
          <section className="rounded-xl border border-[#e5eaf1] bg-white p-5 shadow-sm">
            <h3 className="text-sm font-bold">
              Catatan Mahasiswa
            </h3>
            <p className="mt-3 text-xs leading-6 text-slate-600">
              {data.catatan_mahasiswa}
            </p>
          </section>
        )}

        <p className="text-center text-[10px] text-slate-400">
          SIMAGANG — Sistem Informasi Layanan Magang
        </p>
      </main>
    </div>
  );
}

function Info({
  label,
  value,
}: {
  label: string;
  value: string | null | undefined;
}) {
  return (
    <div>
      <p className="text-[10px] text-slate-400">{label}</p>
      <p className="mt-1 break-words text-xs font-semibold text-slate-700">
        {value || "-"}
      </p>
    </div>
  );
}
