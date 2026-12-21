
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { removeAuthToken } from "../../lib/api";

const menu = [
  {
    label: "Dashboard",
    href: "/admin/dashboard",
    icon: "▦",
  },
  {
    label: "Mahasiswa & DPA",
    href: "/admin/mahasiswa",
    icon: "♙",
  },
  {
    label: "Manajemen Dosen",
    href: "/admin/dosen",
    icon: "♧",
  },
  {
    label: "Akademik",
    href: "/admin/akademik",
    icon: "▤",
  },
  {
    label: "Program Magang",
    href: "/admin/program-magang",
    icon: "▣",
  },
  {
    label: "Pengajuan Magang",
    href: "/admin/pengajuan-magang",
    icon: "▧",
  },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = () => {
    removeAuthToken();
    router.replace("/login");
  };

  return (
    <div className="min-h-screen bg-[#f3f6fb] font-sans text-[13px] text-[#1e293b]">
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

        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <div className="text-xs font-bold text-[#0f172a]">
              Administrator
            </div>
            <div className="text-[10px] text-[#64748b]">
              Admin Sistem
            </div>
          </div>

          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#e6f1fe] text-xs font-bold text-[#0b5cb0]">
            A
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

      <div className="mx-auto flex max-w-[1440px]">
        <aside className="hidden min-h-[calc(100vh-64px)] w-[245px] shrink-0 border-r border-[#e5eaf1] bg-white px-4 py-6 md:block">
          <div className="mb-3 px-3 text-[10px] font-bold tracking-wider text-[#94a3b8]">
            MENU ADMIN
          </div>

          <nav className="space-y-1">
            {menu.map((item) => {
              const active =
                pathname === item.href ||
                (item.href !== "/admin/dashboard" &&
                  pathname.startsWith(item.href));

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
            <div className="text-xs font-bold text-[#0f172a]">
              Administrator
            </div>
            <div className="mt-1 text-[10px] text-[#64748b]">
              Pengelola Sistem SIMAGANG
            </div>
          </div>
        </aside>

        <main className="min-w-0 flex-1 p-4 pb-24 sm:p-6 lg:p-8 md:pb-8">
          {children}
        </main>
      </div>

      <nav className="fixed bottom-0 left-0 right-0 z-30 grid grid-cols-3 border-t border-[#e5eaf1] bg-white md:hidden">
        {menu.map((item) => {
          const active =
            pathname === item.href ||
            (item.href !== "/admin/dashboard" &&
              pathname.startsWith(item.href));

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-1 px-1 py-3 text-[10px] font-semibold ${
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
