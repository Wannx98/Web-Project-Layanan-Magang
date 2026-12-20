
import Link from "next/link";

const shortcuts = [
  {
    title: "Mahasiswa & DPA",
    description:
      "Lihat data mahasiswa dan kelola penetapan dosen pembimbing akademik.",
    href: "/admin/mahasiswa",
    icon: "♙",
  },
  {
    title: "Manajemen Dosen",
    description:
      "Buat akun dosen untuk kebutuhan sistem layanan magang.",
    href: "/admin/dosen",
    icon: "♧",
  },
  {
    title: "Akademik",
    description:
      "Kelola data mata kuliah dan verifikasi pengajuan CPMK dosen.",
    href: "/admin/akademik",
    icon: "▤",
  },
  {
    title: "Program Magang",
    description:
      "Kelola program magang dan periksa pengajuan program dari instansi.",
    href: "/admin/program-magang",
    icon: "▣",
  },
];

export default function AdminDashboardPage() {
  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-6">
      <div>
        <div className="mb-1 text-xs text-[#64748b]">
          Dashboard / Admin
        </div>

        <h1 className="text-[22px] font-bold text-[#0f172a]">
          Dashboard Admin
        </h1>

        <p className="mt-1 text-xs text-[#64748b]">
          Selamat datang di halaman pengelolaan Sistem Informasi Layanan Magang.
        </p>
      </div>

      <section className="rounded-xl border border-[#e5eaf1] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,.04)] sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-xs font-semibold text-[#0f6fd1]">
              SIMAGANG
            </div>

            <h2 className="mt-1 text-lg font-bold text-[#0f172a]">
              Pusat Pengelolaan Administrasi
            </h2>

            <p className="mt-2 max-w-2xl text-xs leading-6 text-[#64748b]">
              Gunakan menu pengelolaan untuk mengatur data akademik,
              mahasiswa, dosen, serta program magang yang tersedia
              dalam sistem.
            </p>
          </div>

          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#e6f1fe] text-2xl font-bold text-[#0f6fd1]">
            S
          </div>
        </div>
      </section>

      <section>
        <div className="mb-3">
          <h2 className="text-sm font-bold text-[#0f172a]">
            Menu Pengelolaan
          </h2>

          <p className="mt-1 text-xs text-[#64748b]">
            Pilih bagian yang ingin dikelola.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {shortcuts.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="group rounded-xl border border-[#e5eaf1] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,.04)] transition hover:border-[#b8d5f5] hover:shadow-md"
            >
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-[#e6f1fe] text-lg text-[#0f6fd1]">
                {item.icon}
              </div>

              <h3 className="text-sm font-bold text-[#0f172a] group-hover:text-[#0f6fd1]">
                {item.title}
              </h3>

              <p className="mt-2 text-xs leading-5 text-[#64748b]">
                {item.description}
              </p>

              <div className="mt-4 text-xs font-semibold text-[#0f6fd1]">
                Buka Pengelolaan →
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
