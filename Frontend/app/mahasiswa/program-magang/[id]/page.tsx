
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  api,
  getAuthToken,
  removeAuthToken,
} from "../../../../lib/api";

interface DokumenPersyaratan {
  id_dokumen_persyaratan: number;
  id_program: number;
  nama_dokumen: string;
  deskripsi: string | null;
  wajib: boolean;
}

interface ProgramMagang {
  id_program: number;
  nama_program: string;
  deskripsi_pekerjaan: string;
  periode_mulai: string;
  periode_selesai: string;
  persyaratan: string;
  link_rekrutmen: string;
  status_program: string;
  dokumen_persyaratans: DokumenPersyaratan[];
  instansi: {
    id_instansi: number;
    nama_instansi: string;
  };
}

interface ProgramDetailResponse {
  success: boolean;
  message: string;
  data: ProgramMagang;
}

interface PengajuanResponse {
  success: boolean;
  message: string;
  data?: unknown;
}

interface RekomendasiAiDetail {
  id_detail: number;
  skor_relevansi: number;
  alasan: string;
  mata_kuliah: {
    id_mk: number;
    kode_mk: string;
    nama_mk: string;
    sks: number;
  };
  cpmk: {
    id_cpmk: number;
    kode_cpmk: string;
    deskripsi: string;
  };
}

interface RekomendasiAiResponse {
  message: string;
  data: {
    id_rekomendasi: number;
    ringkasan: string;
    versi_model: string;
    details: RekomendasiAiDetail[];
  };
}

const MAKSIMAL_UKURAN_FILE = 5 * 1024 * 1024;

export default function DetailProgramMagang() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;

  const [program, setProgram] = useState<ProgramMagang | null>(null);
  const [loading, setLoading] = useState(true);

  const [catatan, setCatatan] = useState("");
  const [dokumen, setDokumen] = useState<
    Record<number, File | null>
  >({});

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [pesanSukses, setPesanSukses] = useState("");
  const [rekomendasiAi, setRekomendasiAi] =
    useState<RekomendasiAiResponse["data"] | null>(null);

  const [loadingAi, setLoadingAi] = useState(false);
  const [errorAi, setErrorAi] = useState("");

  useEffect(() => {
    async function loadDetail() {
      if (!getAuthToken()) {
        router.replace("/login");
        return;
      }

      try {
        const result = await api.get<ProgramDetailResponse>(
          `/program-magang/${id}`
        );

        setProgram(result.data);
        setDokumen({});
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Gagal mengambil detail program."
        );
      } finally {
        setLoading(false);
      }
    }

    if (id) loadDetail();
  }, [id, router]);

  const formatDate = (date: string) =>
    new Date(`${date}T00:00:00`).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

  function pilihFile(
    idPersyaratan: number,
    file: File | null
  ) {
    setError("");
    setPesanSukses("");

    if (!file) {
      setDokumen((sebelumnya) => ({
        ...sebelumnya,
        [idPersyaratan]: null,
      }));
      return;
    }

    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setError("Dokumen harus menggunakan format PDF.");
      return;
    }

    if (file.type && file.type !== "application/pdf") {
      setError("Dokumen harus menggunakan format PDF.");
      return;
    }

    if (file.size > MAKSIMAL_UKURAN_FILE) {
      setError("Ukuran setiap dokumen maksimal 5 MB.");
      return;
    }

    setDokumen((sebelumnya) => ({
      ...sebelumnya,
      [idPersyaratan]: file,
    }));
  }

  async function generateRekomendasiAi() {
    if (!program) return;

    setLoadingAi(true);
    setErrorAi("");
    setRekomendasiAi(null);

    try {
      const result = await api.post<RekomendasiAiResponse>(
        "/mahasiswa/rekomendasi-ai",
        {
          id_program: program.id_program,
        }
      );

      setRekomendasiAi(result.data);
    } catch (err) {
      setErrorAi(
        err instanceof Error
          ? err.message
          : "Gagal membuat rekomendasi AI."
      );
    } finally {
      setLoadingAi(false);
    }
  }

  async function ajukanMagang() {
    setError("");
    setPesanSukses("");

    if (!program) return;

    if (!catatan.trim()) {
      setError("Catatan atau alasan pengajuan wajib diisi.");
      return;
    }

    const daftarPersyaratan = program.dokumen_persyaratans || [];

    if (daftarPersyaratan.length === 0) {
      setError(
        "Program ini belum memiliki dokumen persyaratan. Silakan hubungi admin atau pemilik program."
      );
      return;
    }

    // Periksa dokumen wajib yang belum diunggah
    const dokumenBelumLengkap = daftarPersyaratan.filter(
      (item) => item.wajib && !dokumen[item.id_dokumen_persyaratan]
    );

    if (dokumenBelumLengkap.length > 0) {
      setError(
        `Dokumen wajib belum lengkap: ${dokumenBelumLengkap
          .map((item) => item.nama_dokumen)
          .join(", ")}.`
      );
      return;
    }

    // Ambil dokumen yang benar-benar diunggah
    const dokumenValid = daftarPersyaratan.filter(
      (item) => dokumen[item.id_dokumen_persyaratan]
    );

    if (dokumenValid.length === 0) {
      setError("Belum ada dokumen yang diunggah.");
      return;
    }

    const formData = new FormData();

    formData.append("id_program", String(program.id_program));
    formData.append("catatan_mahasiswa", catatan.trim());

    // Kirim ID persyaratan dan file ke backend
    dokumenValid.forEach((item, index) => {
      const file = dokumen[item.id_dokumen_persyaratan];

      if (!file) return;

      formData.append(
        `dokumen[${index}][id_dokumen_persyaratan]`,
        String(item.id_dokumen_persyaratan)
      );

      formData.append(
        `dokumen[${index}][file]`,
        file
      );
    });

    setSubmitting(true);

    try {
      const result = await api.post<PengajuanResponse>(
        "/mahasiswa/pengajuan-magang",
        formData
      );

      if (result.success) {
        setPesanSukses(
          result.message || "Pengajuan magang berhasil dikirim."
        );

        setTimeout(() => {
          router.push("/mahasiswa/pengajuan-magang");
        }, 1200);
      } else {
        setError(result.message || "Pengajuan gagal dikirim.");
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat mengirim pengajuan."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f3f6fb]">
        <p className="text-sm text-gray-500">
          Memuat detail program...
        </p>
      </div>
    );
  }

  if (error && !program) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f3f6fb] p-6">
        <div className="w-full max-w-md rounded-xl border border-[#e5eaf1] bg-white p-8 text-center">
          <p className="mb-4 text-sm text-red-600">{error}</p>
          <button
            onClick={() => router.back()}
            className="rounded-lg bg-[#0f6fd1] px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
          >
            Kembali
          </button>
        </div>
      </div>
    );
  }

  if (!program) return null;

  const daftarPersyaratan = program.dokumen_persyaratans || [];

  const jumlahDokumenWajib = daftarPersyaratan.filter(
    (item) => item.wajib
  ).length;

  const jumlahDokumenTerunggah = daftarPersyaratan.filter(
    (item) => dokumen[item.id_dokumen_persyaratan]
  ).length;

  return (
    <div className="min-h-screen bg-[#f3f6fb] text-gray-800">
      {/* HEADER */}
      <header className="sticky top-0 z-40 flex h-[72px] items-center justify-between border-b border-[#e5eaf1] bg-white px-5 md:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0f6fd1] text-lg font-bold text-white">
            S
          </div>

          <div>
            <h1 className="text-lg font-bold tracking-tight text-[#0f6fd1]">
              SIMAGANG
            </h1>
            <p className="text-[11px] text-gray-500">
              Sistem Informasi Magang
            </p>
          </div>
        </div>

        <button
          onClick={() => {
            removeAuthToken();
            router.replace("/login");
          }}
          className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 transition hover:bg-gray-50"
        >
          Keluar
        </button>
      </header>

      <div className="mx-auto flex max-w-[1400px] flex-col gap-6 px-4 py-6 md:flex-row md:px-6">
        {/* SIDEBAR */}
        <aside className="h-fit w-full shrink-0 rounded-xl border border-[#e5eaf1] bg-white p-4 md:sticky md:top-[96px] md:w-[240px]">
          <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
            Menu Mahasiswa
          </p>

          <nav className="space-y-1">
            <button
              onClick={() => router.push("/mahasiswa/dashboard")}
              className="w-full rounded-lg px-3 py-3 text-left text-sm font-medium text-gray-600 transition hover:bg-gray-50"
            >
              Dashboard
            </button>

            <button
              onClick={() => router.push("/mahasiswa/program-magang")}
              className="w-full rounded-lg bg-[#e6f1fe] px-3 py-3 text-left text-sm font-semibold text-[#0f6fd1]"
            >
              Program Magang
            </button>

            <button
              onClick={() => router.push("/mahasiswa/pengajuan-magang")}
              className="w-full rounded-lg px-3 py-3 text-left text-sm font-medium text-gray-600 transition hover:bg-gray-50"
            >
              Pengajuan Saya
            </button>
          </nav>
        </aside>

        {/* KONTEN UTAMA */}
        <main className="min-w-0 flex-1">
          <div className="mx-auto max-w-5xl space-y-6">
            <div>
              <button
                onClick={() => router.back()}
                className="mb-3 text-sm font-medium text-[#0f6fd1] hover:underline"
              >
                ← Kembali ke daftar program
              </button>

              <h2 className="text-2xl font-bold text-gray-800">
                Detail Program Magang
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Pelajari informasi program sebelum mengajukan magang.
              </p>
            </div>

            {/* DETAIL PROGRAM */}
            <section className="rounded-xl border border-[#e5eaf1] bg-white p-6">
              <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="mb-2 text-sm font-medium text-[#0f6fd1]">
                    {program.instansi?.nama_instansi || "Instansi"}
                  </p>

                  <h3 className="text-xl font-bold text-gray-800">
                    {program.nama_program}
                  </h3>
                </div>

                <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
                  {program.status_program}
                </span>
              </div>

              <div className="mb-6 grid gap-4 sm:grid-cols-2">
                <div className="rounded-lg bg-[#f7f9fc] p-4">
                  <p className="mb-1 text-xs text-gray-500">
                    Periode Mulai
                  </p>
                  <p className="text-sm font-semibold text-gray-800">
                    {formatDate(program.periode_mulai)}
                  </p>
                </div>

                <div className="rounded-lg bg-[#f7f9fc] p-4">
                  <p className="mb-1 text-xs text-gray-500">
                    Periode Selesai
                  </p>
                  <p className="text-sm font-semibold text-gray-800">
                    {formatDate(program.periode_selesai)}
                  </p>
                </div>
              </div>

              <div className="space-y-5">
                <div>
                  <h4 className="mb-2 text-sm font-semibold text-gray-800">
                    Deskripsi Pekerjaan
                  </h4>
                  <p className="whitespace-pre-line text-sm leading-7 text-gray-600">
                    {program.deskripsi_pekerjaan}
                  </p>
                </div>

                <div>
                  <h4 className="mb-2 text-sm font-semibold text-gray-800">
                    Persyaratan
                  </h4>
                  <p className="whitespace-pre-line text-sm leading-7 text-gray-600">
                    {program.persyaratan || "Tidak ada persyaratan khusus."}
                  </p>
                </div>

                {program.link_rekrutmen && (
                  <div>
                    <h4 className="mb-2 text-sm font-semibold text-gray-800">
                      Link Rekrutmen
                    </h4>

                    <a
                      href={program.link_rekrutmen}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="break-all text-sm font-medium text-[#0f6fd1] hover:underline"
                    >
                      {program.link_rekrutmen}
                    </a>
                  </div>
                )}
              </div>
            </section>
            {/* REKOMENDASI AI */}
            <section className="rounded-xl border border-[#d8e8fb] bg-white p-6">
              <div className="mb-5">
                <div className="flex items-center gap-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-xl">
                    ✨
                  </div>

                  <div>
                    <h3 className="text-lg font-bold text-gray-800">
                      Rekomendasi Mata Kuliah dengan AI
                    </h3>
                    <p className="text-xs text-gray-500">
                      Analisis kecocokan program magang dengan mata kuliah dan CPMK kurikulum.
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-lg bg-[#f4f8fd] p-4">
                <p className="text-sm leading-6 text-gray-600">
                  Sistem AI akan menganalisis deskripsi pekerjaan dan persyaratan
                  program magang, kemudian mencocokkannya dengan mata kuliah serta
                  CPMK terverifikasi dari program studi kamu.
                </p>
              </div>

              <button
                type="button"
                onClick={generateRekomendasiAi}
                disabled={loadingAi}
                className="mt-5 w-full rounded-lg bg-[#0f6fd1] px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
              >
                {loadingAi
                  ? "AI sedang menganalisis..."
                  : rekomendasiAi
                    ? "Analisis Ulang"
                    : "✨ Analisis Kecocokan dengan Mata Kuliah"}
              </button>

              {errorAi && (
                <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                  {errorAi}
                </div>
              )}

              {rekomendasiAi && (
                <div className="mt-6 space-y-5">
                  <div className="rounded-lg border border-green-200 bg-green-50 p-4">
                    <p className="mb-2 text-sm font-semibold text-green-800">
                      Ringkasan Analisis AI
                    </p>

                    <p className="text-sm leading-6 text-green-700">
                      {rekomendasiAi.ringkasan}
                    </p>

                    <p className="mt-3 text-xs text-green-600">
                      Model AI: {rekomendasiAi.versi_model}
                    </p>
                  </div>

                  <div>
                    <div className="mb-3 flex items-center justify-between">
                      <h4 className="text-sm font-bold text-gray-800">
                        Mata Kuliah yang Direkomendasikan
                      </h4>

                      <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                        {rekomendasiAi.details.length} Rekomendasi
                      </span>
                    </div>

                    {rekomendasiAi.details.length === 0 ? (
                      <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-4 text-sm text-yellow-800">
                        AI belum menemukan mata kuliah yang cocok dengan program magang ini.
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {rekomendasiAi.details.map((item, index) => (
                          <div
                            key={item.id_detail}
                            className="rounded-lg border border-gray-200 p-5"
                          >
                            <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
                              <div>
                                <p className="text-xs font-medium text-[#0f6fd1]">
                                  Rekomendasi #{index + 1}
                                </p>

                                <h5 className="mt-1 text-base font-bold text-gray-800">
                                  {item.mata_kuliah.kode_mk} - {item.mata_kuliah.nama_mk}
                                </h5>

                                <p className="mt-1 text-xs text-gray-500">
                                  {item.mata_kuliah.sks} SKS
                                </p>
                              </div>

                              <div className="rounded-lg bg-green-50 px-3 py-2 text-center">
                                <p className="text-lg font-bold text-green-700">
                                  {item.skor_relevansi}%
                                </p>
                                <p className="text-[10px] font-medium text-green-600">
                                  Skor Kecocokan
                                </p>
                              </div>
                            </div>

                            <div className="mb-4">
                              <p className="mb-1 text-xs font-semibold text-gray-500">
                                CPMK yang Sesuai
                              </p>

                              <div className="rounded-lg bg-[#f7f9fc] p-3">
                                <p className="text-xs font-semibold text-gray-700">
                                  {item.cpmk.kode_cpmk}
                                </p>

                                <p className="mt-1 text-sm leading-6 text-gray-600">
                                  {item.cpmk.deskripsi}
                                </p>
                              </div>
                            </div>

                            <div>
                              <p className="mb-1 text-xs font-semibold text-gray-500">
                                Alasan Rekomendasi
                              </p>

                              <p className="text-sm leading-6 text-gray-600">
                                {item.alasan}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <p className="text-xs leading-5 text-gray-400">
                    Hasil rekomendasi AI merupakan saran akademik berdasarkan data
                    kurikulum terverifikasi, bukan keputusan otomatis mengenai
                    konversi SKS.
                  </p>
                </div>
              )}
            </section>

            {/* FORM PENGAJUAN */}
            <section className="rounded-xl border border-[#e5eaf1] bg-white p-6">
              <div className="mb-6">
                <h3 className="text-lg font-bold text-gray-800">
                  Form Pengajuan Magang
                </h3>

                <p className="mt-1 text-sm text-gray-500">
                  Lengkapi alasan pengajuan dan unggah dokumen sesuai persyaratan program.
                </p>
              </div>

              {/* CATATAN MAHASISWA */}
              <div className="mb-6">
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Alasan / Catatan Pengajuan
                  <span className="ml-1 text-red-500">*</span>
                </label>

                <textarea
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                  rows={4}
                  maxLength={1000}
                  placeholder="Jelaskan alasan kamu tertarik mengikuti program magang ini..."
                  className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[#0f6fd1] focus:ring-2 focus:ring-blue-100"
                />

                <p className="mt-1 text-xs text-gray-400">
                  Maksimal 1000 karakter.
                </p>
              </div>

              {/* DOKUMEN PERSYARATAN DINAMIS */}
              <div className="mb-6">
                <div className="mb-3">
                  <label className="block text-sm font-semibold text-gray-700">
                    Dokumen Persyaratan
                    <span className="ml-1 text-red-500">*</span>
                  </label>

                  <p className="mt-1 text-xs text-gray-500">
                    Unggah dokumen sesuai persyaratan yang ditentukan oleh pemilik program.
                    Format PDF, maksimal 5 MB untuk setiap dokumen.
                  </p>
                </div>

                {daftarPersyaratan.length === 0 ? (
                  <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-4 text-sm text-yellow-800">
                    Program ini belum memiliki dokumen persyaratan.
                    Silakan hubungi admin atau pemilik program.
                  </div>
                ) : (
                  <>
                    <div className="mb-4 flex items-center justify-between rounded-lg bg-[#f7f9fc] px-4 py-3">
                      <p className="text-xs text-gray-600">
                        Dokumen berhasil dipilih
                      </p>

                      <p className="text-sm font-semibold text-[#0f6fd1]">
                        {jumlahDokumenTerunggah} / {daftarPersyaratan.length}
                      </p>
                    </div>

                    <div className="space-y-4">
                      {daftarPersyaratan.map((item, index) => (
                        <div
                          key={item.id_dokumen_persyaratan}
                          className="rounded-lg border border-gray-200 bg-[#fbfcfe] p-4"
                        >
                          <div className="mb-3">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-sm font-semibold text-gray-700">
                                {index + 1}. {item.nama_dokumen}
                              </p>

                              {item.wajib ? (
                                <span className="rounded-full bg-red-50 px-2 py-1 text-[10px] font-semibold text-red-600">
                                  Wajib
                                </span>
                              ) : (
                                <span className="rounded-full bg-blue-50 px-2 py-1 text-[10px] font-semibold text-blue-600">
                                  Opsional
                                </span>
                              )}
                            </div>

                            {item.deskripsi && (
                              <p className="mt-1 text-xs leading-5 text-gray-500">
                                {item.deskripsi}
                              </p>
                            )}
                          </div>

                          <div>
                            <label className="mb-2 block text-xs font-medium text-gray-600">
                              Pilih File PDF
                              {item.wajib && (
                                <span className="ml-1 text-red-500">*</span>
                              )}
                            </label>

                            <input
                              type="file"
                              accept=".pdf,application/pdf"
                              onChange={(e) =>
                                pilihFile(
                                  item.id_dokumen_persyaratan,
                                  e.target.files?.[0] || null
                                )
                              }
                              className="block w-full cursor-pointer rounded-lg border border-gray-200 bg-white text-xs text-gray-600 file:mr-3 file:border-0 file:bg-blue-50 file:px-3 file:py-2.5 file:text-xs file:font-semibold file:text-[#0f6fd1] hover:file:bg-blue-100"
                            />

                            {dokumen[item.id_dokumen_persyaratan] && (
                              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                                <p className="break-all text-xs text-green-700">
                                  ✓ {dokumen[item.id_dokumen_persyaratan]?.name}
                                  {" "}(
                                  {(
                                    (dokumen[item.id_dokumen_persyaratan]?.size || 0) /
                                    (1024 * 1024)
                                  ).toFixed(2)} MB)
                                </p>

                                <button
                                  type="button"
                                  onClick={() => {
                                    pilihFile(
                                      item.id_dokumen_persyaratan,
                                      null
                                    );
                                  }}
                                  className="text-xs font-medium text-red-500 hover:text-red-700"
                                >
                                  Hapus file
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>

                    <p className="mt-3 text-xs text-gray-400">
                      {jumlahDokumenWajib} dokumen wajib harus diunggah sebelum pengajuan dapat dikirim.
                    </p>
                  </>
                )}
              </div>

              {/* PESAN */}
              {error && (
                <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              {pesanSukses && (
                <div className="mb-4 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
                  {pesanSukses}
                </div>
              )}

              {/* TOMBOL KIRIM */}
              <div className="flex flex-col-reverse justify-end gap-3 border-t border-gray-100 pt-5 sm:flex-row">
                <button
                  type="button"
                  onClick={() => router.back()}
                  disabled={submitting}
                  className="rounded-lg border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
                >
                  Batal
                </button>

                <button
                  type="button"
                  onClick={ajukanMagang}
                  disabled={
                    submitting ||
                    !!pesanSukses ||
                    daftarPersyaratan.length === 0
                  }
                  className="rounded-lg bg-[#0f6fd1] px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? "Mengirim Pengajuan..." : "Ajukan Magang"}
                </button>
              </div>
            </section>
          </div>
        </main>
      </div>
    </div>
  );
}
