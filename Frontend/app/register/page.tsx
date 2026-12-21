
"use client";

import Link from "next/link";

export default function RegisterPage() {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f3f6fb] px-4 py-10 font-sans text-[#1e293b]">
      <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-blue-100/60 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-24 h-96 w-96 rounded-full bg-sky-100/70 blur-3xl" />

      <div className="relative z-10 w-full max-w-[520px]">
        {/* Brand */}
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

        {/* Selection Card */}
        <section className="rounded-2xl border border-[#e5eaf1] bg-white p-7 shadow-[0_12px_40px_rgba(15,23,42,0.07)] sm:p-9">
          <div className="mb-7 text-center">
            <span className="inline-flex rounded-md bg-[#e6f1fe] px-2.5 py-1 text-[11px] font-bold tracking-wide text-[#0b5cb0]">
              REGISTRASI AKUN
            </span>

            <h2 className="mt-4 text-xl font-bold text-[#0f172a]">
              Pilih Jenis Akun
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Silakan pilih kategori akun yang sesuai untuk melanjutkan proses pendaftaran SIMAGANG.
            </p>
          </div>

          <div className="space-y-4">
            {/* Mahasiswa */}
            <Link
              href="/register/mahasiswa"
              className="group flex items-center gap-4 rounded-xl border border-[#e2e8f0] p-5 transition hover:border-[#0b5cb0] hover:bg-blue-50/50"
            >
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#e6f1fe] text-[#0b5cb0] transition group-hover:bg-[#0b5cb0] group-hover:text-white">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  className="h-7 w-7"
                >
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M20 8v6m3-3h-6" />
                </svg>
              </div>

              <div className="min-w-0 flex-1">
                <h3 className="font-bold text-[#0f172a]">
                  Mahasiswa
                </h3>
                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Untuk mahasiswa yang ingin mengakses layanan dan mengajukan program magang.
                </p>
              </div>

              <span className="text-xl text-slate-400 transition group-hover:translate-x-1 group-hover:text-[#0b5cb0]">
                →
              </span>
            </Link>

            {/* Instansi */}
            <Link
              href="/register/instansi"
              className="group flex items-center gap-4 rounded-xl border border-[#e2e8f0] p-5 transition hover:border-[#0b5cb0] hover:bg-blue-50/50"
            >
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#e6f1fe] text-[#0b5cb0] transition group-hover:bg-[#0b5cb0] group-hover:text-white">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  className="h-7 w-7"
                >
                  <path d="M3 21h18" />
                  <path d="M5 21V7l8-4v18" />
                  <path d="M19 21V11l-6-4" />
                  <path d="M9 9v.01M9 13v.01M9 17v.01M16 14v.01M16 17v.01" />
                </svg>
              </div>

              <div className="min-w-0 flex-1">
                <h3 className="font-bold text-[#0f172a]">
                  Instansi / Mitra
                </h3>
                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Untuk perusahaan atau lembaga yang ingin bergabung sebagai mitra magang.
                </p>
              </div>

              <span className="text-xl text-slate-400 transition group-hover:translate-x-1 group-hover:text-[#0b5cb0]">
                →
              </span>
            </Link>
          </div>

          <div className="mt-7 border-t border-[#edf0f5] pt-5 text-center">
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
