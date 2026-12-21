
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, getAuthToken, removeAuthToken } from "../../../lib/api";

interface DokumenPersyaratan {
  nama_dokumen: string;
  deskripsi: string;
  wajib: boolean;
}

interface FormProgram {
  nama_program: string;
  deskripsi_pekerjaan: string;
  periode_mulai: string;
  periode_selesai: string;
  persyaratan: string;
  link_rekrutmen: string;
}

const initialForm: FormProgram = {
  nama_program: "",
  deskripsi_pekerjaan: "",
  periode_mulai: "",
  periode_selesai: "",
  persyaratan: "",
  link_rekrutmen: "",
};

export default function AjukanProgramInstansi() {
  const router = useRouter();

  const [form, setForm] = useState<FormProgram>(initialForm);
  const [dokumen, setDokumen] = useState<DokumenPersyaratan[]>([
    {
      nama_dokumen: "",
      deskripsi: "",
      wajib: true,
    },
  ]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  function updateForm(
    field: keyof FormProgram,
    value: string
  ) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  function updateDokumen(
    index: number,
    field: keyof DokumenPersyaratan,
    value: string | boolean
  ) {
    setDokumen((current) =>
      current.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      )
    );
  }

  function tambahDokumen() {
    setDokumen((current) => [
      ...current,
      {
        nama_dokumen: "",
        deskripsi: "",
        wajib: true,
      },
    ]);
  }

  function hapusDokumen(index: number) {
    if (dokumen.length === 1) {
      setError("Minimal harus ada satu dokumen persyaratan.");
      return;
    }

    setDokumen((current) =>
      current.filter((_, i) => i !== index)
    );
    setError("");
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!getAuthToken()) {
      router.replace("/login");
      return;
    }

    if (!form.nama_program.trim()) {
      setError("Nama program wajib diisi.");
      return;
    }

    if (
      form.periode_mulai &&
      form.periode_selesai &&
      form.periode_selesai < form.periode_mulai
    ) {
      setError("Tanggal selesai tidak boleh sebelum tanggal mulai.");
      return;
    }

    if (dokumen.some((item) => !item.nama_dokumen.trim())) {
      setError("Nama seluruh dokumen persyaratan wajib diisi.");
      return;
    }

    setLoading(true);

    try {
      const payload = {
        nama_program: form.nama_program.trim(),
        deskripsi_pekerjaan: form.deskripsi_pekerjaan || null,
        periode_mulai: form.periode_mulai || null,
        periode_selesai: form.periode_selesai || null,
        persyaratan: form.persyaratan || null,
        link_rekrutmen: form.link_rekrutmen || null,
        dokumen_persyaratan: dokumen.map((item) => ({
          nama_dokumen: item.nama_dokumen.trim(),
          deskripsi: item.deskripsi || null,
          wajib: item.wajib,
        })),
      };

      const result = await api.post<{ message: string; data: unknown }>(
        "/instansi/program-magang",
        payload
      );

      setSuccess(
        result.message || "Program magang berhasil diajukan."
      );

      setForm(initialForm);
      setDokumen([
        {
          nama_dokumen: "",
          deskripsi: "",
          wajib: true,
        },
      ]);

      setTimeout(() => {
        router.push("/instansi/program-magang");
      }, 1500);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Gagal mengajukan program magang.";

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
    <div className="mx-auto flex max-w-[1000px] flex-col gap-6">
      {/* HEADER */}
      <section>
        <p className="text-[11px] text-slate-500">
          Portal Instansi / Ajukan Program
        </p>

        <h1 className="mt-2 text-2xl font-bold text-[#0f172a]">
          Ajukan Program Magang
        </h1>

        <p className="mt-2 text-xs leading-6 text-slate-500">
          Daftarkan kesempatan magang dari instansi Anda untuk
          diperiksa dan ditampilkan kepada mahasiswa.
        </p>
      </section>

      {/* INFORMATION */}
      <section className="rounded-xl border border-blue-200 bg-blue-50 p-4">
        <div className="flex gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
            i
          </div>

          <div>
            <h3 className="text-xs font-bold text-blue-900">
              Informasi Pengajuan
            </h3>
            <p className="mt-1 text-[11px] leading-5 text-blue-800">
              Program yang Anda daftarkan akan berstatus Menunggu
              Persetujuan sampai diperiksa oleh Admin. Pastikan
              informasi dan dokumen persyaratan sudah benar.
            </p>
          </div>
        </div>
      </section>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* DATA PROGRAM */}
        <section className="rounded-xl border border-[#e5eaf1] bg-white p-5 shadow-sm">
          <div className="mb-5 border-b border-slate-100 pb-4">
            <h2 className="text-sm font-bold text-slate-900">
              Informasi Program
            </h2>
            <p className="mt-1 text-[11px] text-slate-500">
              Masukkan informasi dasar kesempatan magang.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="mb-2 block text-xs font-semibold text-slate-700">
                Nama Program <span className="text-red-500">*</span>
              </label>
              <input
                required
                maxLength={150}
                value={form.nama_program}
                onChange={(e) =>
                  updateForm("nama_program", e.target.value)
                }
                placeholder="Contoh: Software Engineer Intern"
                className="w-full rounded-lg border border-slate-200 px-3 py-3 text-xs outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50"
              />
              <p className="mt-1 text-right text-[10px] text-slate-400">
                {form.nama_program.length}/150 karakter
              </p>
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold text-slate-700">
                Deskripsi Pekerjaan
              </label>
              <textarea
                rows={5}
                value={form.deskripsi_pekerjaan}
                onChange={(e) =>
                  updateForm("deskripsi_pekerjaan", e.target.value)
                }
                placeholder="Jelaskan tugas, tanggung jawab, dan aktivitas mahasiswa selama magang..."
                className="w-full resize-y rounded-lg border border-slate-200 px-3 py-3 text-xs leading-6 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-xs font-semibold text-slate-700">
                  Periode Mulai
                </label>
                <input
                  type="date"
                  value={form.periode_mulai}
                  onChange={(e) =>
                    updateForm("periode_mulai", e.target.value)
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-3 text-xs outline-none focus:border-blue-400"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold text-slate-700">
                  Periode Selesai
                </label>
                <input
                  type="date"
                  min={form.periode_mulai || undefined}
                  value={form.periode_selesai}
                  onChange={(e) =>
                    updateForm("periode_selesai", e.target.value)
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-3 text-xs outline-none focus:border-blue-400"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold text-slate-700">
                Persyaratan Umum
              </label>
              <textarea
                rows={4}
                value={form.persyaratan}
                onChange={(e) =>
                  updateForm("persyaratan", e.target.value)
                }
                placeholder="Contoh: Mahasiswa aktif, memahami dasar pemrograman, mampu bekerja dalam tim..."
                className="w-full resize-y rounded-lg border border-slate-200 px-3 py-3 text-xs leading-6 outline-none focus:border-blue-400"
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold text-slate-700">
                Link Rekrutmen
              </label>
              <input
                type="url"
                value={form.link_rekrutmen}
                onChange={(e) =>
                  updateForm("link_rekrutmen", e.target.value)
                }
                placeholder="https://contoh.com/rekrutmen"
                className="w-full rounded-lg border border-slate-200 px-3 py-3 text-xs outline-none focus:border-blue-400"
              />
              <p className="mt-1 text-[10px] text-slate-400">
                Opsional. Masukkan URL lengkap jika tersedia.
              </p>
            </div>
          </div>
        </section>

        {/* DOCUMENT REQUIREMENTS */}
        <section className="rounded-xl border border-[#e5eaf1] bg-white p-5 shadow-sm">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Dokumen Persyaratan
              </h2>
              <p className="mt-1 text-[11px] text-slate-500">
                Tentukan dokumen yang harus disiapkan mahasiswa.
              </p>
            </div>

            <button
              type="button"
              onClick={tambahDokumen}
              className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2.5 text-[11px] font-semibold text-blue-700 hover:bg-blue-100"
            >
              + Tambah Dokumen
            </button>
          </div>

          <div className="space-y-4">
            {dokumen.map((item, index) => (
              <div
                key={index}
                className="rounded-xl border border-slate-200 bg-slate-50 p-4"
              >
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-800">
                    Dokumen #{index + 1}
                  </h3>

                  <button
                    type="button"
                    onClick={() => hapusDokumen(index)}
                    className="text-[11px] font-semibold text-red-600 hover:text-red-800"
                  >
                    Hapus
                  </button>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="mb-2 block text-[11px] font-semibold text-slate-700">
                      Nama Dokumen <span className="text-red-500">*</span>
                    </label>
                    <input
                      required
                      maxLength={100}
                      value={item.nama_dokumen}
                      onChange={(e) =>
                        updateDokumen(
                          index,
                          "nama_dokumen",
                          e.target.value
                        )
                      }
                      placeholder="Contoh: CV / Curriculum Vitae"
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-blue-400"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-[11px] font-semibold text-slate-700">
                      Deskripsi Dokumen
                    </label>
                    <input
                      value={item.deskripsi}
                      onChange={(e) =>
                        updateDokumen(
                          index,
                          "deskripsi",
                          e.target.value
                        )
                      }
                      placeholder="Keterangan tambahan mengenai dokumen..."
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-blue-400"
                    />
                  </div>

                  <label className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={item.wajib}
                      onChange={(e) =>
                        updateDokumen(
                          index,
                          "wajib",
                          e.target.checked
                        )
                      }
                      className="h-4 w-4 accent-[#0f6fd1]"
                    />
                    <span className="text-[11px] font-medium text-slate-700">
                      Dokumen wajib dikumpulkan mahasiswa
                    </span>
                  </label>
                </div>
              </div>
            ))}
          </div>

          <p className="mt-4 text-[10px] text-slate-400">
            Minimal satu dokumen persyaratan harus didaftarkan.
          </p>
        </section>

        {/* ERROR / SUCCESS */}
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4">
            <p className="text-xs font-medium text-red-700">
              {error}
            </p>
          </div>
        )}

        {success && (
          <div className="rounded-lg border border-green-200 bg-green-50 p-4">
            <p className="text-xs font-medium text-green-700">
              {success}
            </p>
            <p className="mt-1 text-[10px] text-green-600">
              Mengarahkan ke daftar program magang...
            </p>
          </div>
        )}

        {/* ACTIONS */}
        <div className="flex flex-wrap items-center justify-end gap-3 rounded-xl border border-[#e5eaf1] bg-white p-5 shadow-sm">
          <button
            type="button"
            disabled={loading}
            onClick={() => router.push("/instansi/dashboard")}
            className="rounded-lg border border-slate-200 px-5 py-3 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            Batal
          </button>

          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-[#0f6fd1] px-6 py-3 text-xs font-semibold text-white shadow-sm transition hover:bg-[#0b5cb0] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Mengirim Pengajuan..." : "Kirim Pengajuan"}
          </button>
        </div>
      </form>

      <footer className="border-t border-[#e5eaf1] py-5 text-center text-[10px] text-slate-500">
        SIMAGANG — Sistem Informasi Layanan Magang
      </footer>
    </div>
  );
}
