
"use client";

import { useState, FormEvent, ChangeEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "../../../lib/api";

interface RegisterResponse {
  message: string;
}

export default function RegisterMahasiswaPage() {
  const router = useRouter();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    nim: "",
    nama: "",
    prodi: "",
    angkatan: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  function handleChange(
    e: ChangeEvent<HTMLInputElement>
  ) {
    setForm((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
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

    if (!Number.isInteger(Number(form.angkatan))) {
      setError("Tahun angkatan harus berupa angka.");
      setLoading(false);
      return;
    }

    try {
      const result = await api.post<RegisterResponse>("/register", {
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        nim: form.nim.trim(),
        nama: form.nama.trim(),
        prodi: form.prodi.trim(),
        angkatan: Number(form.angkatan),
      });

      setSuccess(result.message || "Registrasi berhasil!");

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
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f3f6fb] px-4 py-10 font-sans text-[#1e293b]">
      <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-blue-100/60 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-24 h-96 w-96 rounded-full bg-sky-100/70 blur-3xl" />

      <div className="relative z-10 w-full max-w-[540px]">
        {/* Brand */}
        <div className="mb-7 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0b5cb0] text-2xl font-bold text-white shadow-lg shadow-blue-900/15">
            S
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-[#0f172a]">
            SIMAGANG
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Sistem Informasi Layanan Magang
          </p>
        </div>

        {/* Registration Card */}
        <section className="rounded-2xl border border-[#e5eaf1] bg-white p-7 shadow-[0_12px_40px_rgba(15,23,42,0.07)] sm:p-9">
          <div className="mb-6">
            <Link
              href="/register"
              className="mb-5 inline-flex items-center gap-2 text-xs font-semibold text-slate-500 transition hover:text-[#0b5cb0]"
            >
              <span>←</span>
              Kembali ke pilihan akun
            </Link>

            <div>
              <span className="inline-flex rounded-md bg-[#e6f1fe] px-2.5 py-1 text-[11px] font-bold tracking-wide text-[#0b5cb0]">
                REGISTRASI MAHASISWA
              </span>

              <h2 className="mt-4 text-xl font-bold text-[#0f172a]">
                Buat Akun Mahasiswa
              </h2>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                Lengkapi informasi akun dan identitas akademik untuk mulai menggunakan layanan magang SIMAGANG.
              </p>
            </div>
          </div>

          <form onSubmit={handleRegister} className="space-y-4">
            {/* Account Information */}
            <div>
              <h3 className="mb-4 text-sm font-bold text-[#0f172a]">
                Informasi Akun
              </h3>

              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="name"
                    className="mb-2 block text-[13px] font-semibold text-slate-700"
                  >
                    Nama Akun
                  </label>

                  <input
                    id="name"
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="Masukkan nama"
                    required
                    maxLength={255}
                    autoComplete="name"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label
                    htmlFor="email"
                    className="mb-2 block text-[13px] font-semibold text-slate-700"
                  >
                    Email
                  </label>

                  <input
                    id="email"
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="nama@email.com"
                    required
                    maxLength={255}
                    autoComplete="email"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label
                    htmlFor="password"
                    className="mb-2 block text-[13px] font-semibold text-slate-700"
                  >
                    Password
                  </label>

                  <div className="relative">
                    <input
                      id="password"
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
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#0b5cb0] hover:text-[#094d94]"
                    >
                      {showPassword ? "Sembunyikan" : "Lihat"}
                    </button>
                  </div>

                  <p className="mt-1.5 text-xs text-slate-400">
                    Gunakan password minimal 8 karakter.
                  </p>
                </div>
              </div>
            </div>

            {/* Academic Information */}
            <div className="border-t border-[#edf0f5] pt-5">
              <h3 className="mb-1 text-sm font-bold text-[#0f172a]">
                Identitas Akademik
              </h3>

              <p className="mb-4 text-xs text-slate-400">
                Isi sesuai dengan data akademik mahasiswa.
              </p>

              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="nim"
                    className="mb-2 block text-[13px] font-semibold text-slate-700"
                  >
                    NIM
                  </label>

                  <input
                    id="nim"
                    name="nim"
                    value={form.nim}
                    onChange={handleChange}
                    placeholder="Masukkan NIM"
                    required
                    className={inputClass}
                  />
                </div>

                <div>
                  <label
                    htmlFor="nama"
                    className="mb-2 block text-[13px] font-semibold text-slate-700"
                  >
                    Nama Lengkap Mahasiswa
                  </label>

                  <input
                    id="nama"
                    name="nama"
                    value={form.nama}
                    onChange={handleChange}
                    placeholder="Nama sesuai data akademik"
                    required
                    maxLength={255}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label
                    htmlFor="prodi"
                    className="mb-2 block text-[13px] font-semibold text-slate-700"
                  >
                    Program Studi
                  </label>

                  <input
                    id="prodi"
                    name="prodi"
                    value={form.prodi}
                    onChange={handleChange}
                    placeholder="Contoh: Teknik Informatika"
                    required
                    className={inputClass}
                  />
                </div>

                <div>
                  <label
                    htmlFor="angkatan"
                    className="mb-2 block text-[13px] font-semibold text-slate-700"
                  >
                    Tahun Angkatan
                  </label>

                  <input
                    id="angkatan"
                    name="angkatan"
                    type="number"
                    value={form.angkatan}
                    onChange={handleChange}
                    placeholder="Contoh: 2025"
                    required
                    min="2000"
                    max="2100"
                    className={inputClass}
                  />
                </div>
              </div>
            </div>

            {/* Feedback */}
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

            {/* Submit */}
            <button
              type="submit"
              disabled={loading || !!success}
              className="w-full rounded-lg bg-[#0b5cb0] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#094d94] focus:outline-none focus:ring-4 focus:ring-blue-100 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Memproses..." : "Daftar Akun Mahasiswa"}
            </button>
          </form>

          <div className="mt-6 border-t border-[#edf0f5] pt-5 text-center">
            <p className="text-sm text-slate-500">
              Sudah memiliki akun?{" "}
              <Link
                href="/login"
                className="font-semibold text-[#0b5cb0] hover:underline"
              >
                Masuk di sini
              </Link>
            </p>
          </div>
        </section>

        <p className="mt-6 text-center text-xs text-slate-400">
          © 2026 SIMAGANG. All rights reserved.
          <br />
          UIN Syarif Hidayatullah Jakarta
        </p>
      </div>
    </main>
  );
}
