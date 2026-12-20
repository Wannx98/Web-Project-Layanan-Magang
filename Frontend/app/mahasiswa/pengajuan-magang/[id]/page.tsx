
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  api,
  getAuthToken,
  removeAuthToken,
} from "../../../../lib/api";

interface DokumenPengajuan {
  id_dokumen: number;
  id_pengajuan: number;
  id_dokumen_persyaratan: number;
  nama_dokumen: string;
  jenis_dokumen: string | null;
  url_file: string;
  tanggal_upload: string;
  status_verifikasi: string;
  catatan_verifikasi: string | null;
  dokumen_persyaratan?: {
    id_dokumen_persyaratan: number;
    nama_dokumen: string;
    wajib: boolean;
  } | null;
}

interface DokumenPersyaratan {
  id_dokumen_persyaratan: number;
  nama_dokumen: string;
  wajib: boolean;
}

interface Screening {
  id_screening: number;
  id_pengajuan: number;
  id_dosen: number | null;
  id_admin: number | null;
  tanggal_screening: string;
  hasil: string;
  catatan: string | null;
}

interface PengajuanMagang {
  id_pengajuan: number;
  id_mahasiswa: number;
  id_program: number;
  id_dosen: number | null;
  dosen: {
    id_dosen: number;
    nama: string;
  } | null;
  tanggal_pengajuan: string;
  status: string;
  catatan_mahasiswa: string | null;
  program: {
    id_program: number;
    nama_program: string;
    deskripsi_pekerjaan?: string;
    periode_mulai?: string;
    periode_selesai?: string;
    instansi?: {
      id_instansi: number;
      nama_instansi: string;
    } | null;
    dokumen_persyaratans?: DokumenPersyaratan[];
  } | null;
  dokumen_pengajuans: DokumenPengajuan[];
  screenings?: Screening[];
}

interface PengajuanResponse {
  success: boolean;
  total: number;
  data: PengajuanMagang[];
}

interface ProfileResponse {
  message: string;
  data: {
    nama: string;
  };
}

const STATUS_LABEL: Record<string, string> = {
  MENUNGGU_SCREENING: "Menunggu Screening",
  PERLU_PERBAIKAN_DOSEN: "Perlu Perbaikan Dosen",
  DISETUJUI_DOSEN: "Disetujui Dosen",
  DITOLAK_DOSEN: "Ditolak Dosen",
  MENUNGGU_VERIFIKASI_ADMIN: "Menunggu Verifikasi Admin",
  DISETUJUI_ADMIN: "Disetujui Admin",
  DITOLAK_ADMIN: "Ditolak Admin",
  MENUNGGU_KONFIRMASI_INSTANSI: "Menunggu Konfirmasi Instansi",
  DITERIMA_INSTANSI: "Diterima Instansi",
  DITOLAK_INSTANSI: "Ditolak Instansi",
  BERJALAN: "Magang Berjalan",
};

const STATUS_STYLE: Record<string, string> = {
  MENUNGGU_SCREENING:
    "bg-amber-50 text-amber-700 border-amber-200",
  PERLU_PERBAIKAN_DOSEN:
    "bg-orange-50 text-orange-700 border-orange-200",
  DISETUJUI_DOSEN:
    "bg-green-50 text-green-700 border-green-200",
  DITOLAK_DOSEN:
    "bg-red-50 text-red-700 border-red-200",
  MENUNGGU_VERIFIKASI_ADMIN:
    "bg-amber-50 text-amber-700 border-amber-200",
  DISETUJUI_ADMIN:
    "bg-green-50 text-green-700 border-green-200",
  DITOLAK_ADMIN:
    "bg-red-50 text-red-700 border-red-200",
  MENUNGGU_KONFIRMASI_INSTANSI:
    "bg-amber-50 text-amber-700 border-amber-200",
  DITERIMA_INSTANSI:
    "bg-green-50 text-green-700 border-green-200",
  DITOLAK_INSTANSI:
    "bg-red-50 text-red-700 border-red-200",
  BERJALAN:
    "bg-blue-50 text-blue-700 border-blue-200",
};

export default function DetailPengajuanMagangPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;

  const [pengajuan, setPengajuan] =
    useState<PengajuanMagang | null>(null);

  const [namaMahasiswa, setNamaMahasiswa] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [catatanEdit, setCatatanEdit] = useState("");
  const [filePengganti, setFilePengganti] =
    useState<Record<number, File>>({});

  const [submitting, setSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState("");
  const [submitError, setSubmitError] = useState("");

  async function loadData() {
    const [pengajuanResult, profileResult] = await Promise.all([
      api.get<PengajuanResponse>("/mahasiswa/pengajuan-magang"),
      api.get<ProfileResponse>("/mahasiswa/profile"),
    ]);

    const dataPengajuan = pengajuanResult.data.find(
      (item) => String(item.id_pengajuan) === id
    );

    if (!dataPengajuan) {
      throw new Error("Data pengajuan tidak ditemukan.");
    }

    setPengajuan(dataPengajuan);
    setNamaMahasiswa(profileResult.data.nama);
    setCatatanEdit(dataPengajuan.catatan_mahasiswa || "");
  }

  useEffect(() => {
    async function initialize() {
      if (!getAuthToken()) {
        router.replace("/login");
        return;
      }

      try {
        await loadData();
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

    if (id) initialize();
  }, [id, router]);

  async function handleLogout() {
    try {
      await api.post("/logout");
    } catch {
      // Token tetap dihapus jika request gagal.
    } finally {
      removeAuthToken();
      router.replace("/login");
    }
  }

  function formatDate(date?: string | null) {
    if (!date) return "-";

    return new Date(`${date}T00:00:00`).toLocaleDateString(
      "id-ID",
      {
        day: "numeric",
        month: "long",
        year: "numeric",
      }
    );
  }

  function getDocumentUrl(path: string) {
    if (path.startsWith("http://") || path.startsWith("https://")) {
      return path;
    }

    const baseUrl = (
      process.env.NEXT_PUBLIC_API_URL ||
      "http://127.0.0.1:8000/api"
    ).replace(/\/api\/?$/, "");

    return `${baseUrl}/storage/${path.replace(/^\/+/, "")}`;
  }

  function getVerificationStyle(status: string) {
    switch (status) {
      case "DISETUJUI":
      case "VALID":
        return "bg-green-50 text-green-700 border-green-200";

      case "DITOLAK":
      case "TIDAK_VALID":
        return "bg-red-50 text-red-700 border-red-200";

      default:
        return "bg-amber-50 text-amber-700 border-amber-200";
    }
  }

  const screeningsDosen = [...(pengajuan?.screenings || [])]
    .filter((item) => item.id_dosen !== null)
    .sort((a, b) => {
      const dateCompare =
        new Date(b.tanggal_screening).getTime() -
        new Date(a.tanggal_screening).getTime();

      return dateCompare || b.id_screening - a.id_screening;
    });

  const screeningTerbaru = screeningsDosen[0];

  const isPerluPerbaikan =
    pengajuan?.status === "PERLU_PERBAIKAN_DOSEN";

  const dokumenList = pengajuan?.dokumen_pengajuans || [];

  const persyaratanList =
    pengajuan?.program?.dokumen_persyaratans || [];

  function getExistingDocument(idPersyaratan: number) {
    return dokumenList.find(
      (item) =>
        Number(item.id_dokumen_persyaratan) ===
        Number(idPersyaratan)
    );
  }

  async function handleResubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!pengajuan || !isPerluPerbaikan) return;

    setSubmitting(true);
    setSubmitError("");
    setSubmitMessage("");

    try {
      const formData = new FormData();

      formData.append("catatan_mahasiswa", catatanEdit);

      Object.entries(filePengganti).forEach(
        ([idPersyaratan, file], index) => {
          formData.append(
            `dokumen[${index}][id_dokumen_persyaratan]`,
            idPersyaratan
          );

          formData.append(
            `dokumen[${index}][file]`,
            file
          );
        }
      );

      const token = getAuthToken();

      const baseUrl =
        process.env.NEXT_PUBLIC_API_URL ||
        "http://127.0.0.1:8000/api";

      const response = await fetch(
        `${baseUrl}/mahasiswa/pengajuan-magang/${pengajuan.id_pengajuan}/resubmit`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
          body: formData,
        }
      );

      const result = await response.json();

      if (!response.ok) {
        if (response.status === 401) {
          removeAuthToken();
          router.replace("/login");
          return;
        }

        const missing = result.dokumen_belum_lengkap
          ? ` Dokumen belum lengkap: ${result.dokumen_belum_lengkap.join(", ")}`
          : "";

        throw new Error(
          (result.message || "Gagal mengirim ulang pengajuan.") +
            missing
        );
      }

      setSubmitMessage(
        result.message ||
          "Pengajuan berhasil diperbaiki dan dikirim ulang."
      );

      setFilePengganti({});
      await loadData();
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat mengirim ulang."
      );
    } finally {
      setSubmitting(false);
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

  if (error || !pengajuan) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f3f6fb] p-5">
        <div className="w-full max-w-md rounded-xl border border-[#e5eaf1] bg-white p-8 text-center">
          <h2 className="mt-3 text-base font-bold text-slate-800">
            Pengajuan Tidak Ditemukan
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            {error || "Data pengajuan tidak tersedia."}
          </p>

          <button
            onClick={() =>
              router.push("/mahasiswa/pengajuan-magang")
            }
            className="mt-5 rounded-lg bg-[#0f6fd1] px-5 py-2.5 text-xs font-semibold text-white"
          >
            Kembali ke Pengajuan
          </button>
        </div>
      </main>
    );
  }

  const status = pengajuan.status;

  return (
    <div className="min-h-screen bg-[#f3f6fb] font-sans text-[#1e293b]">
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

        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <p className="text-xs font-semibold text-slate-800">
              {namaMahasiswa}
            </p>
            <p className="text-[11px] text-slate-500">Mahasiswa</p>
          </div>

          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#e6f1fe] text-sm font-bold text-[#0b5cb0]">
            {namaMahasiswa.charAt(0).toUpperCase() || "M"}
          </div>

          <button
            onClick={handleLogout}
            className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
          >
            Keluar
          </button>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1600px]">
        <aside className="sticky top-[64px] hidden h-[calc(100vh-64px)] w-[245px] shrink-0 overflow-y-auto border-r border-[#e5eaf1] bg-white px-4 py-6 lg:block">
          <p className="mb-2 px-2 text-[10px] font-bold tracking-wider text-[#5b6b7e]">
            HALAMAN
          </p>

          <nav className="space-y-1">
            <a
              href="/mahasiswa/dashboard"
              className="flex items-center gap-3 rounded-md px-3 py-2.5 text-xs text-slate-700 hover:bg-slate-50"
            >
              ▦ Dashboard
            </a>
          </nav>

          <p className="mb-2 mt-7 px-2 text-[10px] font-bold tracking-wider text-[#5b6b7e]">
            JENIS LAYANAN
          </p>

          <nav className="space-y-1">
            <a
              href="/mahasiswa/program-magang"
              className="flex items-center gap-3 rounded-md px-3 py-2.5 text-xs text-slate-700 hover:bg-slate-50"
            >
              ▣ Program Magang
            </a>

            <a
              href="/mahasiswa/pengajuan-magang"
              className="flex items-center gap-3 rounded-md bg-[#e6f1fe] px-3 py-2.5 text-xs font-semibold text-[#0b5cb0]"
            >
              ▤ Pengajuan Magang
            </a>

            <a
              href="/mahasiswa/rekomendasi-ai"
              className="flex items-center gap-3 rounded-md px-3 py-2.5 text-xs text-slate-700 hover:bg-slate-50"
            >
              ✧ Rekomendasi Mata Kuliah
            </a>

            <a
              href="/mahasiswa/dashboard#konversi"
              className="flex items-center gap-3 rounded-md px-3 py-2.5 text-xs text-slate-700 hover:bg-slate-50"
            >
              ▧ Konversi SKS
            </a>
          </nav>

          <p className="mb-2 mt-7 px-2 text-[10px] font-bold tracking-wider text-[#5b6b7e]">
            AKUN
          </p>

          <a
            href="/mahasiswa/dashboard#profil"
            className="flex items-center gap-3 rounded-md px-3 py-2.5 text-xs text-slate-700 hover:bg-slate-50"
          >
            ◉ Profil Mahasiswa
          </a>

          <div className="mt-10 rounded-lg border border-[#e5eaf1] bg-[#f8fafc] p-3">
            <p className="text-[11px] font-semibold text-slate-700">
              Pusat Layanan Magang
            </p>
            <p className="mt-1 text-[10px] leading-5 text-slate-500">
              Kelola pengajuan dan pantau proses magang melalui SIMAGANG.
            </p>
          </div>
        </aside>

        <main className="min-w-0 flex-1 p-4 md:p-7">
          <div className="mx-auto flex max-w-[1200px] flex-col gap-6">
            <section>
              <button
                onClick={() =>
                  router.push("/mahasiswa/pengajuan-magang")
                }
                className="mb-3 text-xs text-[#0b5cb0] hover:underline"
              >
                ← Kembali ke Daftar Pengajuan
              </button>

              <p className="text-[11px] text-slate-500">
                Layanan Mahasiswa / Pengajuan Magang / Detail
              </p>

              <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-[#0f172a] md:text-2xl">
                    Detail Pengajuan Magang
                  </h2>
                  <p className="mt-2 text-xs text-[#5b6b7e]">
                    Informasi pengajuan #{pengajuan.id_pengajuan}.
                  </p>
                </div>

                <span
                  className={`rounded-full border px-3 py-2 text-xs font-semibold ${
                    STATUS_STYLE[status] ||
                    "border-slate-200 bg-slate-50 text-slate-600"
                  }`}
                >
                  {STATUS_LABEL[status] || status.replaceAll("_", " ")}
                </span>
              </div>
            </section>

            {isPerluPerbaikan && (
              <section className="rounded-xl border border-orange-200 bg-orange-50 p-5">
                <div className="flex items-start gap-3">
                  <span className="text-xl">⚠</span>
                  <div>
                    <h3 className="text-sm font-bold text-orange-800">
                      Pengajuan Memerlukan Perbaikan
                    </h3>
                    <p className="mt-1 text-xs leading-6 text-orange-800">
                      Dosen pembimbing meminta Anda memperbaiki pengajuan.
                      Silakan baca catatan screening, perbaiki dokumen yang
                      diperlukan, kemudian kirim ulang pengajuan.
                    </p>
                  </div>
                </div>
              </section>
            )}

            <section className="rounded-[10px] border border-[#e5eaf1] bg-white p-5 shadow-sm">
              <div className="mb-5 flex items-center gap-2">
                <span className="h-4 w-[3px] rounded bg-[#0f6fd1]" />
                <h3 className="text-sm font-bold text-slate-900">
                  Informasi Pengajuan
                </h3>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <p className="text-[10px] text-slate-400">
                    Nomor Pengajuan
                  </p>
                  <p className="mt-1 text-sm font-semibold">
                    #{pengajuan.id_pengajuan}
                  </p>
                </div>

                <div>
                  <p className="text-[10px] text-slate-400">
                    Tanggal Pengajuan
                  </p>
                  <p className="mt-1 text-sm font-semibold">
                    {formatDate(pengajuan.tanggal_pengajuan)}
                  </p>
                </div>

                <div>
                  <p className="text-[10px] text-slate-400">
                    Status Pengajuan
                  </p>
                  <p className="mt-1 text-sm font-semibold">
                    {STATUS_LABEL[status] || status.replaceAll("_", " ")}
                  </p>
                </div>

                <div>
                  <p className="text-[10px] text-slate-400">
                    Dosen Pembimbing
                  </p>
                  <p className="mt-1 text-sm font-semibold">
                    {pengajuan.dosen?.nama || "Belum ditentukan"}
                  </p>
                </div>
              </div>
            </section>

            <section className="rounded-[10px] border border-[#e5eaf1] bg-white p-5 shadow-sm">
              <div className="mb-5 flex items-center gap-2">
                <span className="h-4 w-[3px] rounded bg-[#0f6fd1]" />
                <h3 className="text-sm font-bold text-slate-900">
                  Informasi Program Magang
                </h3>
              </div>

              {pengajuan.program ? (
                <>
                  <h4 className="text-base font-bold text-slate-900">
                    {pengajuan.program.nama_program}
                  </h4>

                  <p className="mt-1 text-xs font-medium text-[#0b5cb0]">
                    {pengajuan.program.instansi?.nama_instansi ||
                      "Instansi tidak tersedia"}
                  </p>

                  {pengajuan.program.deskripsi_pekerjaan && (
                    <p className="mt-4 whitespace-pre-line text-xs leading-6 text-slate-600">
                      {pengajuan.program.deskripsi_pekerjaan}
                    </p>
                  )}

                  <div className="mt-4 grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
                    <div>
                      <p className="text-[10px] text-slate-400">
                        Periode Mulai
                      </p>
                      <p className="mt-1 text-xs font-semibold">
                        {formatDate(pengajuan.program.periode_mulai)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400">
                        Periode Selesai
                      </p>
                      <p className="mt-1 text-xs font-semibold">
                        {formatDate(pengajuan.program.periode_selesai)}
                      </p>
                    </div>
                  </div>
                </>
              ) : (
                <p className="text-xs text-slate-500">
                  Informasi program tidak tersedia.
                </p>
              )}
            </section>

            {/* CATATAN SCREENING DOSEN */}
            <section className="rounded-[10px] border border-[#e5eaf1] bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center gap-2">
                <span className="h-4 w-[3px] rounded bg-orange-500" />
                <h3 className="text-sm font-bold text-slate-900">
                  Riwayat Screening Dosen
                </h3>
              </div>

              {screeningsDosen.length === 0 ? (
                <p className="rounded-lg bg-slate-50 p-4 text-xs text-slate-500">
                  Belum ada catatan screening dari dosen.
                </p>
              ) : (
                <div className="space-y-4">
                  {screeningsDosen.map((screening, index) => {
                    const hasilStyle =
                      screening.hasil === "DISETUJUI"
                        ? "bg-green-50 text-green-700 border-green-200"
                        : screening.hasil === "PERLU_PERBAIKAN"
                          ? "bg-orange-50 text-orange-700 border-orange-200"
                          : "bg-red-50 text-red-700 border-red-200";

                    const hasilLabel =
                      screening.hasil === "DISETUJUI"
                        ? "Disetujui"
                        : screening.hasil === "PERLU_PERBAIKAN"
                          ? "Perlu Perbaikan"
                          : "Ditolak";

                    return (
                      <div
                        key={screening.id_screening}
                        className="rounded-lg border border-slate-200 p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span
                            className={`rounded-full border px-3 py-1 text-[10px] font-semibold ${hasilStyle}`}
                          >
                            {hasilLabel}
                          </span>

                          <span className="text-[10px] text-slate-400">
                            {formatDate(screening.tanggal_screening)}
                          </span>
                        </div>

                        <p className="mt-3 text-[11px] font-semibold text-slate-600">
                          Catatan Dosen
                          {index === 0 && (
                            <span className="ml-2 text-orange-600">
                              (Terbaru)
                            </span>
                          )}
                        </p>

                        <p className="mt-2 whitespace-pre-line rounded-lg bg-slate-50 p-3 text-xs leading-6 text-slate-700">
                          {screening.catatan || "Tidak ada catatan."}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* CATATAN MAHASISWA */}
            <section className="rounded-[10px] border border-[#e5eaf1] bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center gap-2">
                <span className="h-4 w-[3px] rounded bg-[#0f6fd1]" />
                <h3 className="text-sm font-bold text-slate-900">
                  Catatan Mahasiswa
                </h3>
              </div>

              {isPerluPerbaikan ? (
                <textarea
                  value={catatanEdit}
                  onChange={(e) => setCatatanEdit(e.target.value)}
                  maxLength={1000}
                  rows={4}
                  placeholder="Perbarui catatan pengajuan Anda..."
                  className="w-full rounded-lg border border-slate-200 p-3 text-xs leading-6 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                />
              ) : (
                <div className="rounded-lg bg-[#f8fafc] p-4">
                  <p className="whitespace-pre-line text-xs leading-6 text-slate-700">
                    {pengajuan.catatan_mahasiswa ||
                      "Tidak ada catatan pengajuan."}
                  </p>
                </div>
              )}
            </section>

            {/* DOKUMEN PENDUKUNG */}
            <section className="rounded-[10px] border border-[#e5eaf1] bg-white p-5 shadow-sm">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="h-4 w-[3px] rounded bg-[#0f6fd1]" />
                  <h3 className="text-sm font-bold text-slate-900">
                    Dokumen Pendukung
                  </h3>
                </div>

                <span className="rounded-full bg-[#e6f1fe] px-3 py-1.5 text-[10px] font-semibold text-[#0b5cb0]">
                  {dokumenList.length} Dokumen
                </span>
              </div>

              {isPerluPerbaikan && (
                <p className="mb-4 rounded-lg bg-orange-50 p-3 text-xs leading-5 text-orange-800">
                  Pilih file PDF baru hanya untuk dokumen yang ingin
                  diperbaiki. Dokumen lama yang tidak diganti akan tetap
                  digunakan.
                </p>
              )}

              {dokumenList.length === 0 && !isPerluPerbaikan ? (
                <p className="text-xs text-slate-500">
                  Belum ada dokumen pendukung.
                </p>
              ) : (
                <div className="space-y-3">
                  {persyaratanList.map((persyaratan) => {
                    const existing = getExistingDocument(
                      persyaratan.id_dokumen_persyaratan
                    );

                    return (
                      <div
                        key={persyaratan.id_dokumen_persyaratan}
                        className="rounded-lg border border-[#e5eaf1] p-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <p className="text-xs font-semibold text-slate-800">
                              {persyaratan.nama_dokumen}
                            </p>
                            <p className="mt-1 text-[10px] text-slate-500">
                              {persyaratan.wajib ? "Wajib" : "Opsional"}
                            </p>
                          </div>

                          {existing && (
                            <span
                              className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold ${getVerificationStyle(
                                existing.status_verifikasi
                              )}`}
                            >
                              {existing.status_verifikasi.replaceAll("_", " ")}
                            </span>
                          )}
                        </div>

                        {existing && (
                          <div className="mt-3 rounded-lg bg-slate-50 p-3">
                            <p className="break-all text-[11px] font-medium text-slate-700">
                              {existing.nama_dokumen}
                            </p>

                            <p className="mt-1 text-[10px] text-slate-400">
                              Diunggah: {formatDate(existing.tanggal_upload)}
                            </p>

                            <a
                              href={getDocumentUrl(existing.url_file)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-2 inline-block text-[11px] font-semibold text-blue-600 hover:underline"
                            >
                              Lihat PDF
                            </a>

                            {existing.catatan_verifikasi && (
                              <p className="mt-2 text-[11px] text-slate-600">
                                Catatan verifikasi: {existing.catatan_verifikasi}
                              </p>
                            )}
                          </div>
                        )}

                        {isPerluPerbaikan && (
                          <div className="mt-3">
                            <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                              {existing
                                ? "Ganti dokumen (opsional)"
                                : "Unggah dokumen"}
                            </label>

                            <input
                              type="file"
                              accept=".pdf,application/pdf"
                              onChange={(e) => {
                                const file = e.target.files?.[0];

                                setFilePengganti((previous) => {
                                  const updated = { ...previous };

                                  if (file) {
                                    updated[
                                      persyaratan.id_dokumen_persyaratan
                                    ] = file;
                                  } else {
                                    delete updated[
                                      persyaratan.id_dokumen_persyaratan
                                    ];
                                  }

                                  return updated;
                                });
                              }}
                              className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:text-[11px] file:font-semibold file:text-blue-700 hover:file:bg-blue-100"
                            />

                            {filePengganti[
                              persyaratan.id_dokumen_persyaratan
                            ] && (
                              <p className="mt-2 break-all text-[10px] text-green-700">
                                File baru:{" "}
                                {
                                  filePengganti[
                                    persyaratan.id_dokumen_persyaratan
                                  ].name
                                }
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {persyaratanList.length === 0 && dokumenList.length > 0 && (
                <div className="space-y-3">
                  {dokumenList.map((dokumen) => (
                    <div
                      key={dokumen.id_dokumen}
                      className="rounded-lg border border-slate-200 p-4"
                    >
                      <p className="text-xs font-semibold">
                        {dokumen.jenis_dokumen || dokumen.nama_dokumen}
                      </p>
                      <a
                        href={getDocumentUrl(dokumen.url_file)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 inline-block text-xs text-blue-600 hover:underline"
                      >
                        Lihat PDF
                      </a>
                    </div>
                  ))}
                  {isPerluPerbaikan && (
                    <p className="text-xs text-red-600">
                      Data persyaratan program belum tersedia. Periksa
                      relasi program.dokumenPersyaratans di backend.
                    </p>
                  )}
                </div>
              )}
            </section>

            {/* TOMBOL KIRIM ULANG */}
            {isPerluPerbaikan && (
              <section className="rounded-xl border border-orange-200 bg-white p-5 shadow-sm">
                <h3 className="text-sm font-bold text-slate-900">
                  Kirim Ulang Pengajuan
                </h3>

                <p className="mt-2 text-xs leading-6 text-slate-500">
                  Pastikan catatan dan dokumen sudah diperbaiki sebelum
                  mengirim ulang. Pengajuan ini akan kembali ke tahap
                  screening dosen dengan nomor pengajuan yang sama.
                </p>

                {submitError && (
                  <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                    {submitError}
                  </div>
                )}

                {submitMessage && (
                  <div className="mt-4 rounded-lg border border-green-200 bg-green-50 p-3 text-xs text-green-700">
                    {submitMessage}
                  </div>
                )}

                <button
                  type="button"
                  disabled={submitting}
                  onClick={(e) => {
                    const form = e.currentTarget.closest("section");
                    const formElement = form?.querySelector("form");
                    formElement?.requestSubmit();
                  }}
                  className="mt-4 rounded-lg bg-[#0f6fd1] px-5 py-3 text-xs font-semibold text-white transition hover:bg-[#0b5cb0] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting ? "Mengirim..." : "Kirim Ulang Pengajuan"}
                </button>

                <form onSubmit={handleResubmit} className="hidden">
                  <button type="submit">Submit</button>
                </form>
              </section>
            )}

            <section className="rounded-[10px] border border-[#e5eaf1] bg-white p-5 shadow-sm">
              <h3 className="text-sm font-bold text-slate-900">
                Informasi
              </h3>

              <p className="mt-2 text-xs leading-6 text-slate-500">
                Status verifikasi dokumen dan status pengajuan dapat
                diperbarui oleh pihak terkait. Silakan periksa halaman
                ini secara berkala untuk mengetahui perkembangan
                pengajuan magang Anda.
              </p>
            </section>

            <footer className="border-t border-[#e5eaf1] py-5 text-center text-[10px] text-slate-500">
              SIMAGANG — Sistem Informasi Layanan Magang
            </footer>
          </div>
        </main>
      </div>
    </div>
  );
}
