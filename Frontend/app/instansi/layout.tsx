
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  api,
  getAuthToken,
  removeAuthToken,
} from "../../lib/api";

const menu = [
  { label: "Dashboard", href: "/instansi/dashboard", icon: "▦" },
  { label: "Program Magang", href: "/instansi/program-magang", icon: "▣" },
  { label: "Ajukan Program", href: "/instansi/ajukan-program", icon: "＋" },
  { label: "Pelamar Magang", href: "/instansi/pelamar", icon: "♙" },
  { label: "Profil Instansi", href: "/instansi/profile", icon: "♧" },
];

type ProfileResponse = {
  message: string;
  data: {
    nama_instansi: string;
    kontak_email: string;
    user?: {
      name?: string;
      email?: string;
    };
  };
};

export default function InstansiLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const [namaInstansi, setNamaInstansi] = useState("Memuat...");
  const [email, setEmail] = useState("");
  const [initial, setInitial] = useState("I");

  useEffect(() => {
    async function loadAccount() {
      if (!getAuthToken()) {
        router.replace("/login");
        return;
      }

      try {
        const response = await api.get<ProfileResponse>(
          "/instansi/profile"
        );

        const nama =
          response.data.nama_instansi ||
          response.data.user?.name ||
          "Instansi";

        const emailAkun =
          response.data.user?.email ||
          response.data.kontak_email ||
          "";

        setNamaInstansi(nama);
        setEmail(emailAkun);
        setInitial(nama.trim().charAt(0).toUpperCase() || "I");
      } catch (error) {
        console.error("Gagal mengambil identitas instansi:", error);

        setNamaInstansi("Portal Instansi");

        // Jika token tidak valid, arahkan ke login.
        if (
          error instanceof Error &&
          (error.message.includes("401") ||
            error.message.toLowerCase().includes("unauthenticated"))
        ) {
          removeAuthToken();
          router.replace("/login");
        }
      }
    }

    loadAccount();
  }, [router]);

  function handleLogout() {
    removeAuthToken();
    router.replace("/login");
  }

  return (
    <div className="min-h-screen bg-[#f3f6fb] font-sans text-[13px] text-[#1e293b]">

      {/* HEADER */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#e5eaf1] bg-white px-5 sm:px-6">

        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0f6fd1] text-sm font-bold text-white">
            S
          </div>

          <div>
            <div className="text-sm font-bold tracking-wide text-[#0f172a]">
              SIMAGANG
            </div>
            <div className="text-[10px] text-[#64748b]">
              Sistem Informasi Layanan Magang
            </div>
          </div>
        </div>

        {/* IDENTITAS AKUN */}
        <div className="flex items-center gap-3">

          <div className="hidden max-w-[220px] text-right sm:block">
            <div className="truncate text-xs font-bold text-[#0f172a]">
              {namaInstansi}
            </div>

            <div className="truncate text-[10px] text-[#64748b]">
              {email || "Akun Instansi"}
            </div>
          </div>

          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#e6f1fe] text-xs font-bold text-[#0b5cb0]">
            {initial}
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="rounded-lg border border-[#cbd5e1] bg-white px-3 py-2 text-xs font-semibold text-[#475569] hover:bg-slate-50"
          >
            Keluar
          </button>

        </div>
      </header>

      {/* SIDEBAR DAN CONTENT */}
      <div className="mx-auto flex max-w-[1440px]">

        <aside className="hidden min-h-[calc(100vh-64px)] w-[245px] shrink-0 border-r border-[#e5eaf1] bg-white px-4 py-6 md:block">

          <div className="mb-3 px-3 text-[10px] font-bold tracking-wider text-[#94a3b8]">
            MENU INSTANSI
          </div>

          <nav className="space-y-1">
            {menu.map((item) => {
              const active =
                pathname === item.href ||
                pathname.startsWith(`${item.href}/`);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 rounded-lg px-3 py-3 text-xs font-semibold transition ${
                    active
                      ? "bg-[#e6f1fe] text-[#0b5cb0]"
                      : "text-[#475569] hover:bg-slate-50"
                  }`}
                >
                  <span className="text-base">{item.icon}</span>
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="mb-3 mt-8 px-3 text-[10px] font-bold tracking-wider text-[#94a3b8]">
            AKUN
          </div>

          <div className="rounded-lg bg-[#f8fafc] p-3">
            <div className="truncate text-xs font-bold text-[#0f172a]">
              {namaInstansi}
            </div>
            <div className="mt-1 break-all text-[10px] text-[#64748b]">
              {email || "Mitra penyedia program magang"}
            </div>
          </div>

        </aside>

        <main className="min-w-0 flex-1 p-4 pb-24 sm:p-6 lg:p-8 md:pb-8">
          {children}
        </main>

      </div>

      {/* MOBILE NAVIGATION */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 grid grid-cols-5 border-t border-[#e5eaf1] bg-white md:hidden">
        {menu.map((item) => {
          const active =
            pathname === item.href ||
            pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-1 px-1 py-3 text-center text-[9px] font-semibold ${
                active ? "text-[#0b5cb0]" : "text-[#64748b]"
              }`}
            >
              <span className="text-base">{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

    </div>
  );
}
