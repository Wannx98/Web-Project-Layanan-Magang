
"use client";

import { useState, FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "../../../lib/api";

interface RegisterResponse {
  message: string;
  data?: unknown;
}

export default function RegisterInstansiPage() {
  const router = useRouter();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    nama_instansi: "",
    alamat: "",
    website: "",
    kontak_email: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  }

  async function handleRegister(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setLoading(true);
    setError("");
    setSuccess("");

    if (form.password.length < 8) {
      setError("Password minimal terdiri dari 8 karakter.");
      setLoading(false);
      return;
    }

    try {
      const result = await api.post<RegisterResponse>(
        "/register-instansi",
        {
          ...form,
          alamat: form.alamat || null,
          website: form.website || null,
          kontak_email: form.kontak_email || null,
        }
      );

      setSuccess(result.message || "Registrasi instansi berhasil!");

      setTimeout(() => {
        router.replace("/login");
      }, 1500);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat registrasi."
      );
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full rounded-lg border border-[#dce3ec] bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-400 focus:border-[#2563eb] focus:ring-4 focus:ring-blue-50";

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f3f6fb] px-4 py-10 font-sans text-[#1e293b]">
      <div className="w-full max-w-[540px]">
        <div className="mb-7 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0b5cb0] text-2xl font-bold text-white shadow-lg shadow-blue-900/15">
            S
          </div>

          <h1 className="text-2xl font-bold text-[#0f172a]">
            SIMAGANG
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Pendaftaran Akun Mitra Instansi
          </p>
        </div>

        <section className="rounded-2xl border border-[#e5eaf1] bg-white p-7 shadow-[0_12px_40px_rgba(15,23,42,0.06)] sm:p-9">
          <div className="mb-6">
            <span className="rounded-md bg-[#e6f1fe] px-2.5 py-1 text-[11px] font-bold tracking-wide text-[#0b5cb0]">
              REGISTRASI MITRA
            </span>

            <h2 className="mt-4 text-xl font-bold text-[#0f172a]">
              Daftarkan Instansi
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Lengkapi informasi akun dan identitas instansi untuk bergabung sebagai mitra layanan magang.
            </p>
          </div>

          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label className="mb-2 block text-[13px] font-semibold text-slate-700">
                Nama Pengelola Akun
              </label>
              <input
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Nama penanggung jawab akun"
                required
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-2 block text-[13px] font-semibold text-slate-700">
                Email Akun
              </label>
              <input
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                placeholder="email@perusahaan.com"
                required
                autoComplete="email"
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-2 block text-[13px] font-semibold text-slate-700">
                Password
              </label>

              <div className="relative">
                <input
                  name="password"
                  type={showPassword ? "text" : "password"}
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Minimal 8 karakter"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  className={`${inputClass} pr-20`}
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#0b5cb0]"
                >
                  {showPassword ? "Sembunyikan" : "Lihat"}
                </button>
              </div>
            </div>

            <div className="border-t border-[#edf0f5] pt-4">
              <h3 className="mb-4 text-sm font-bold text-[#0f172a]">
                Informasi Instansi
              </h3>

              <div className="space-y-4">
                <div>
                  <label className="mb-2 block text-[13px] font-semibold text-slate-700">
                    Nama Instansi
                  </label>
                  <input
                    name="nama_instansi"
                    value={form.nama_instansi}
                    onChange={handleChange}
                    placeholder="Nama perusahaan atau lembaga"
                    required
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-2 block text-[13px] font-semibold text-slate-700">
                    Alamat Instansi
                    <span className="ml-1 font-normal text-slate-400">
                      (Opsional)
                    </span>
                  </label>
                  <textarea
                    name="alamat"
                    value={form.alamat}
                    onChange={handleChange}
                    placeholder="Alamat lengkap instansi"
                    rows={3}
                    className={`${inputClass} resize-none`}
                  />
                </div>

                <div>
                  <label className="mb-2 block text-[13px] font-semibold text-slate-700">
                    Website
                    <span className="ml-1 font-normal text-slate-400">
                      (Opsional)
                    </span>
                  </label>
                  <input
                    name="website"
                    type="url"
                    value={form.website}
                    onChange={handleChange}
                    placeholder="https://www.perusahaan.com"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-2 block text-[13px] font-semibold text-slate-700">
                    Email Kontak Instansi
                    <span className="ml-1 font-normal text-slate-400">
                      (Opsional)
                    </span>
                  </label>
                  <input
                    name="kontak_email"
                    type="email"
                    value={form.kontak_email}
                    onChange={handleChange}
                    placeholder="hrd@perusahaan.com"
                    className={inputClass}
                  />
                </div>
              </div>
            </div>

            {error && (
              <div className="rounded-lg border border-red-100 bg-red-50 p-3 text-sm text-red-700">
                {error}
              </div>
            )}

            {success && (
              <div className="rounded-lg border border-green-100 bg-green-50 p-3 text-sm text-green-700">
                {success} Mengalihkan ke halaman login...
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !!success}
              className="w-full rounded-lg bg-[#0b5cb0] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#094d94] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Memproses..." : "Daftarkan Instansi"}
            </button>
          </form>

          <div className="mt-6 border-t border-[#edf0f5] pt-5 text-center">
            <p className="text-sm text-slate-500">
              Sudah memiliki akun?{" "}
              <Link
                href="/login"
                className="font-semibold text-[#0b5cb0] hover:underline"
              >
                Masuk
              </Link>
            </p>
          </div>
        </section>

        <p className="mt-5 text-center text-xs text-slate-400">
          © 2026 SIMAGANG · UIN Syarif Hidayatullah Jakarta
        </p>
      </div>
    </main>
  );
}
