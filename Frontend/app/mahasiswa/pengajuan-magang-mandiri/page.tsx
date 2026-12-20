
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  api,
  getAuthToken,
  removeAuthToken,
} from "../../../lib/api";

interface Dokumen {
  nama_dokumen: string;
  jenis_dokumen: string;
  file: File | null;
}

interface PengajuanResponse {
  success: boolean;
  message?: string;
}

const initialDokumen: Dokumen = {
  nama_dokumen: "",
  jenis_dokumen: "",
  file: null,
};

export default function PengajuanMagangMandiriPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [form, setForm] = useState({
    nama_instansi: "",
    alamat_instansi: "",
    website_instansi: "",
    email_instansi: "",
    nama_posisi: "",
    deskripsi_pekerjaan: "",
    periode_mulai: "",
    periode_selesai: "",
    link_rekrutmen: "",
    catatan_mahasiswa: "",
  });

  const [dokumen, setDokumen] = useState<Dokumen[]>([
    { ...initialDokumen },
  ]);

  useEffect(() => {
    if (!getAuthToken()) {
      router.replace("/login");
    }
  }, [router]);

  function updateForm(
    field: keyof typeof form,
    value: string
  ) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function updateDokumen(
    index: number,
    field: keyof Dokumen,
    value: string | File | null
  ) {
    setDokumen((previous) =>
      previous.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      )
    );
  }

  function addDokumen() {
    setDokumen((previous) => [
      ...previous,
      { ...initialDokumen },
    ]);
  }

  function removeDokumen(index: number) {
    if (dokumen.length === 1) return;

    setDokumen((previous) =>
      previous.filter((_, i) => i !== index)
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (
      new Date(form.periode_selesai) <=
      new Date(form.periode_mulai)
    ) {
      setError("Tanggal selesai harus setelah tanggal mulai.");
      return;
    }

    if (dokumen.some((item) => !item.nama_dokumen.trim() || !item.file)) {
      setError("Lengkapi nama dan file untuk setiap dokumen.");
      return;
    }

    if (
      dokumen.some(
        (item) =>
          item.file &&
          (item.file.type !== "application/pdf" ||
            item.file.size > 5 * 1024 * 1024)
      )
    ) {
      setError("Setiap dokumen harus berupa PDF dengan ukuran maksimal 5 MB.");
      return;
    }

    const formData = new FormData();

    Object.entries(form).forEach(([key, value]) => {
      if (value.trim()) {
        formData.append(key, value);
      }
    });

    dokumen.forEach((item, index) => {
      formData.append(
        `dokumen[${index}][nama_dokumen]`,
        item.nama_dokumen
      );

      if (item.jenis_dokumen) {
        formData.append(
          `dokumen[${index}][jenis_dokumen]`,
          item.jenis_dokumen
        );
      }

      if (item.file) {
        formData.append(
          `dokumen[${index}][file]`,
          item.file
        );
      }
    });

    try {
      setLoading(true);

      const response = await api.post<PengajuanResponse>(
        "/mahasiswa/pengajuan-magang-mandiri",
        formData
      );

      setSuccess(
        response.message ||
          "Pengajuan magang mandiri berhasil dikirim."
      );

      setTimeout(() => {
        router.push("/mahasiswa/pengajuan-magang-mandiri");
      }, 1500);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Gagal mengirim pengajuan.";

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

  return (
    <div className="min-h-screen bg-[#f3f6fb] font-sans text-slate-800">
      <header className="flex h-16 items-center justify-between border-b border-[#e5eaf1] bg-white px-5 md:px-8">
        <div>
          <h1 className="text-base font-bold tracking-wide text-[#0b477f]">
            SIMAGANG
          </h1>
          <p className="text-[10px] text-slate-500">
            Sistem Informasi Layanan Magang
          </p>
        </div>

        <button
          onClick={() => router.push("/mahasiswa/pengajuan-magang")}
          className="text-xs font-semibold text-[#0b5cb0] hover:underline"
        >
          ← Kembali
        </button>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8 md:px-7">
        <button
          onClick={() => router.push("/mahasiswa/pengajuan-magang")}
          className="mb-4 text-xs text-[#0b5cb0] hover:underline"
        >
          ← Daftar Pengajuan
        </button>

        <div className="mb-7">
          <p className="text-[11px] text-slate-500">
            Layanan Mahasiswa / Pengajuan Magang Mandiri
          </p>

          <h2 className="mt-2 text-2xl font-bold text-slate-900">
            Pengajuan Magang Mandiri
          </h2>

          <p className="mt-2 max-w-2xl text-xs leading-6 text-slate-500">
            Ajukan kesempatan magang yang Anda temukan sendiri.
            Pengajuan akan diverifikasi Admin terlebih dahulu,
            kemudian diperiksa oleh Dosen Pembimbing.
          </p>
        </div>

        <div className="mb-6 rounded-lg border border-blue-200 bg-blue-50 p-4">
          <p className="text-xs font-bold text-blue-800">
            Informasi alur pengajuan
          </p>
          <p className="mt-2 text-xs leading-5 text-blue-700">
            1. Mahasiswa mengisi informasi perusahaan dan posisi.
            <br />
            2. Admin memverifikasi instansi dan kelengkapan administrasi.
            <br />
            3. Dosen memeriksa kesesuaian akademik.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <section className="rounded-xl border border-[#e5eaf1] bg-white p-5 shadow-sm md:p-6">
            <h3 className="border-b border-slate-100 pb-3 text-sm font-bold">
              01. Informasi Instansi
            </h3>

            <div className="mt-5 grid gap-4 md:grid-cols-2">
              <Field label="Nama Instansi *">
                <input
                  required
                  value={form.nama_instansi}
                  onChange={(e) =>
                    updateForm("nama_instansi", e.target.value)
                  }
                  placeholder="Contoh: PT Teknologi Indonesia"
                  className={inputStyle}
                />
              </Field>

              <Field label="Email Instansi">
                <input
                  type="email"
                  value={form.email_instansi}
                  onChange={(e) =>
                    updateForm("email_instansi", e.target.value)
                  }
                  placeholder="hr@perusahaan.com"
                  className={inputStyle}
                />
              </Field>

              <Field label="Website Instansi">
                <input
                  type="url"
                  value={form.website_instansi}
                  onChange={(e) =>
                    updateForm("website_instansi", e.target.value)
                  }
                  placeholder="https://perusahaan.com"
                  className={inputStyle}
                />
              </Field>

              <Field label="Alamat Instansi *">
                <input
                  required
                  value={form.alamat_instansi}
                  onChange={(e) =>
                    updateForm("alamat_instansi", e.target.value)
                  }
                  placeholder="Alamat lengkap perusahaan"
                  className={inputStyle}
                />
              </Field>
            </div>
          </section>

          <section className="rounded-xl border border-[#e5eaf1] bg-white p-5 shadow-sm md:p-6">
            <h3 className="border-b border-slate-100 pb-3 text-sm font-bold">
              02. Informasi Posisi Magang
            </h3>

            <div className="mt-5 space-y-4">
              <Field label="Nama Posisi *">
                <input
                  required
                  value={form.nama_posisi}
                  onChange={(e) =>
                    updateForm("nama_posisi", e.target.value)
                  }
                  placeholder="Contoh: Backend Developer Intern"
                  className={inputStyle}
                />
              </Field>

              <Field label="Deskripsi Pekerjaan">
                <textarea
                  rows={4}
                  value={form.deskripsi_pekerjaan}
                  onChange={(e) =>
                    updateForm("deskripsi_pekerjaan", e.target.value)
                  }
                  placeholder="Jelaskan pekerjaan dan tanggung jawab selama magang..."
                  className={inputStyle}
                />
              </Field>

              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Tanggal Mulai *">
                  <input
                    required
                    type="date"
                    value={form.periode_mulai}
                    onChange={(e) =>
                      updateForm("periode_mulai", e.target.value)
                    }
                    className={inputStyle}
                  />
                </Field>

                <Field label="Tanggal Selesai *">
                  <input
                    required
                    type="date"
                    min={form.periode_mulai || undefined}
                    value={form.periode_selesai}
                    onChange={(e) =>
                      updateForm("periode_selesai", e.target.value)
                    }
                    className={inputStyle}
                  />
                </Field>
              </div>

              <Field label="Link Rekrutmen">
                <input
                  type="url"
                  value={form.link_rekrutmen}
                  onChange={(e) =>
                    updateForm("link_rekrutmen", e.target.value)
                  }
                  placeholder="https://..."
                  className={inputStyle}
                />
              </Field>
            </div>
          </section>

          <section className="rounded-xl border border-[#e5eaf1] bg-white p-5 shadow-sm md:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold">
                  03. Dokumen Persyaratan
                </h3>
                <p className="mt-1 text-[11px] text-slate-500">
                  Format PDF, maksimal 5 MB per dokumen.
                </p>
              </div>

              <button
                type="button"
                onClick={addDokumen}
                className="rounded-lg border border-blue-200 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50"
              >
                + Tambah Dokumen
              </button>
            </div>

            <div className="mt-5 space-y-4">
              {dokumen.map((item, index) => (
                <div
                  key={index}
                  className="rounded-lg border border-slate-200 bg-slate-50 p-4"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-xs font-bold">
                      Dokumen {index + 1}
                    </p>

                    {dokumen.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeDokumen(index)}
                        className="text-[11px] font-semibold text-red-600 hover:underline"
                      >
                        Hapus
                      </button>
                    )}
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <Field label="Nama Dokumen *">
                      <input
                        required
                        value={item.nama_dokumen}
                        onChange={(e) =>
                          updateDokumen(
                            index,
                            "nama_dokumen",
                            e.target.value
                          )
                        }
                        placeholder="Contoh: CV"
                        className={inputStyle}
                      />
                    </Field>

                    <Field label="Jenis Dokumen">
                      <input
                        value={item.jenis_dokumen}
                        onChange={(e) =>
                          updateDokumen(
                            index,
                            "jenis_dokumen",
                            e.target.value
                          )
                        }
                        placeholder="Contoh: Dokumen Pendukung"
                        className={inputStyle}
                      />
                    </Field>

                    <div className="md:col-span-2">
                      <Field label="File PDF *">
                        <input
                          required
                          type="file"
                          accept=".pdf,application/pdf"
                          onChange={(e) =>
                            updateDokumen(
                              index,
                              "file",
                              e.target.files?.[0] || null
                            )
                          }
                          className={inputStyle}
                        />
                      </Field>

                      {item.file && (
                        <p className="mt-2 text-[11px] text-green-700">
                          File dipilih: {item.file.name}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-[#e5eaf1] bg-white p-5 shadow-sm md:p-6">
            <h3 className="border-b border-slate-100 pb-3 text-sm font-bold">
              04. Catatan Tambahan
            </h3>

            <div className="mt-5">
              <Field label="Catatan Mahasiswa">
                <textarea
                  rows={4}
                  value={form.catatan_mahasiswa}
                  onChange={(e) =>
                    updateForm("catatan_mahasiswa", e.target.value)
                  }
                  placeholder="Tambahkan informasi yang perlu diketahui Admin atau Dosen..."
                  className={inputStyle}
                />
              </Field>
            </div>
          </section>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-xs text-red-700">
              {error}
            </div>
          )}

          {success && (
            <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-xs text-green-700">
              {success}
            </div>
          )}

          <div className="flex flex-wrap justify-end gap-3">
            <button
              type="button"
              onClick={() => router.back()}
              disabled={loading}
              className="rounded-lg border border-slate-300 bg-white px-5 py-3 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Batal
            </button>

            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-[#0f6fd1] px-6 py-3 text-xs font-semibold text-white shadow-sm hover:bg-[#0b5cb0] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Mengirim Pengajuan..." : "Kirim Pengajuan"}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}

const inputStyle =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-3 text-xs text-slate-700 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100";

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-2">
      <span className="text-[11px] font-semibold text-slate-600">
        {label}
      </span>
      {children}
    </label>
  );
}
