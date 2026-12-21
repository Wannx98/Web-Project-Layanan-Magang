
"use client";

import { useState, FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, setAuthToken } from "../../lib/api";

interface LoginResponse {
  message: string;
  token: string;
  user: {
    id: number;
    name: string;
    email: string;
    role: string;
  };
}

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  async function handleLogin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setLoading(true);
    setError("");

    try {
      const result = await api.post<LoginResponse>("/login", {
        email,
        password,
      });

      const dashboardRoutes: Record<string, string> = {
        mahasiswa: "/mahasiswa/dashboard",
        dosen: "/dosen/dashboard",
        admin: "/admin/dashboard",
        instansi: "/instansi/dashboard",
      };

      const destination = dashboardRoutes[result.user.role];

      if (!destination) {
        setError("Role akun tidak dikenali.");
        return;
      }

      setAuthToken(result.token);
      router.replace(destination);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat login."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f3f6fb] px-4 py-10 font-sans text-[#1e293b]">
      <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-blue-100/60 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-24 h-96 w-96 rounded-full bg-sky-100/70 blur-3xl" />

      <div className="relative z-10 w-full max-w-[440px]">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#0b5cb0] text-3xl font-bold text-white shadow-lg shadow-blue-900/15">
            S
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-[#0f172a]">
            SIMAGANG
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Sistem Informasi Layanan Magang
          </p>
        </div>

        <section className="rounded-2xl border border-[#e5eaf1] bg-white p-7 shadow-[0_12px_40px_rgba(15,23,42,0.07)] sm:p-9">
          <div className="mb-7">
            <span className="inline-flex rounded-md bg-[#e6f1fe] px-2.5 py-1 text-[11px] font-bold tracking-wide text-[#0b5cb0]">
              PORTAL AKADEMIK
            </span>

            <h2 className="mt-4 text-xl font-bold text-[#0f172a]">
              Selamat Datang
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Masuk ke akun SIMAGANG untuk mengakses layanan magang dan MBKM.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-[13px] font-semibold text-slate-700"
              >
                Email
              </label>

              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                required
                autoComplete="email"
                className="w-full rounded-lg border border-[#dce3ec] bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-400 focus:border-[#2563eb] focus:ring-4 focus:ring-blue-50"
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
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  required
                  autoComplete="current-password"
                  className="w-full rounded-lg border border-[#dce3ec] bg-white px-4 py-3 pr-16 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-400 focus:border-[#2563eb] focus:ring-4 focus:ring-blue-50"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#0b5cb0] hover:text-[#094d94]"
                >
                  {showPassword ? "Sembunyikan" : "Lihat"}
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-lg border border-red-100 bg-red-50 p-3 text-sm text-red-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-[#0b5cb0] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#094d94] focus:outline-none focus:ring-4 focus:ring-blue-100 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Sedang masuk..." : "Masuk ke SIMAGANG"}
            </button>
          </form>

          <div className="mt-6 border-t border-[#edf0f5] pt-5 text-center">
            <p className="text-sm text-slate-500">
              Belum memiliki akun?{" "}
              <Link
                href="/register"
                className="font-semibold text-[#0b5cb0] hover:underline"
              >
                Daftar di sini
              </Link>
            </p>

            <p className="mt-2 text-xs text-slate-400">
              Pendaftaran tersedia bagi mahasiswa dan mitra instansi.
            </p>
          </div>

          <div className="mt-6 border-t border-[#edf0f5] pt-5 text-center">
            <p className="text-xs leading-5 text-slate-400">
              Sistem Informasi Layanan Magang
              <br />
              UIN Syarif Hidayatullah Jakarta
            </p>
          </div>
        </section>

        <p className="mt-6 text-center text-xs text-slate-400">
          © 2026 SIMAGANG. All rights reserved.
        </p>
      </div>
    </main>
  );
}
