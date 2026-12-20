
"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { api, getAuthToken, removeAuthToken } from "../../../lib/api";

interface MahasiswaProfile {
  id_mahasiswa: number;
  nim: string;
  nama: string;
  email: string;
  prodi: string;
  angkatan: number;
  dosen_pembimbing: {
    id_dosen: number;
    nama: string;
    nidn: string;
  } | null;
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
  instansi: {
    id_instansi: number;
    nama_instansi: string;
  };
}

interface Screening {
  id_screening: number;
  id_pengajuan: number;
  id_dosen: number | null;
  id_admin: number | null;
  tanggal_screening: string;
  hasil: string;
  catatan: string | null;
}

interface PengajuanMagang {
  id_pengajuan: number;
  id_mahasiswa: number;
  id_program: number;
  id_dosen: number | null;
  tanggal_pengajuan: string;
  status: string;
  catatan_mahasiswa: string | null;
  program: {
    id_program: number;
    nama_program: string;
    instansi?: {
      id_instansi: number;
      nama_instansi: string;
    } | null;
  } | null;
  screenings?: Screening[];
}

interface ProfileResponse {
  message: string;
  data: MahasiswaProfile;
}

interface DashboardResponse {
  message: string;
  user: string;
}

interface ProgramResponse {
  success: boolean;
  total: number;
  data: ProgramMagang[];
}

interface PengajuanResponse {
  success: boolean;
  total: number;
  data: PengajuanMagang[];
}

interface TimelineStage {
  title: string;
  description: string;
  date?: string;
}

export default function MahasiswaDashboard() {
  const router = useRouter();

  const [profile, setProfile] = useState<MahasiswaProfile | null>(null);
  const [programs, setPrograms] = useState<ProgramMagang[]>([]);
  const [pengajuanList, setPengajuanList] = useState<PengajuanMagang[]>([]);
  const [selectedPengajuanId, setSelectedPengajuanId] = useState<number | null>(null);
  const [welcome, setWelcome] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadDashboard() {
      if (!getAuthToken()) {
        router.replace("/login");
        return;
      }

      try {
        const [
          dashboard,
          profileResult,
          programResult,
          pengajuanResult,
        ] = await Promise.all([
          api.get<DashboardResponse>("/mahasiswa/dashboard"),
          api.get<ProfileResponse>("/mahasiswa/profile"),
          api.get<ProgramResponse>("/program-magang"),
          api.get<PengajuanResponse>("/mahasiswa/pengajuan-magang"),
        ]);

        setWelcome(dashboard.message);
        setProfile(profileResult.data);
        setPrograms(programResult.data);
        setPengajuanList(pengajuanResult.data);

        if (pengajuanResult.data.length > 0) {
          setSelectedPengajuanId(pengajuanResult.data[0].id_pengajuan);
        }
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Gagal mengambil data.";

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

    loadDashboard();
  }, [router]);

  async function handleLogout() {
    try {
      await api.post("/logout");
    } catch {
      // Token tetap dihapus jika request logout gagal.
    } finally {
      removeAuthToken();
      router.replace("/login");
    }
  }

  const formatDate = (date: string) =>
    new Date(`${date}T00:00:00`).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  const formatDateTime = (date: string) =>
    new Date(date).toLocaleString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  const selectedPengajuan = useMemo(
    () =>
      pengajuanList.find(
        (item) => item.id_pengajuan === selectedPengajuanId
      ) || null,
    [pengajuanList, selectedPengajuanId]
  );

  const totalPengajuan = pengajuanList.length;

  const menungguScreening = pengajuanList.filter(
    (item) => item.status === "MENUNGGU_SCREENING"
  ).length;

  const disetujui = pengajuanList.filter((item) =>
    [
      "DISETUJUI_DOSEN",
      "MENUNGGU_VERIFIKASI_ADMIN",
      "DISETUJUI_ADMIN",
      "MENUNGGU_KONFIRMASI_INSTANSI",
      "DITERIMA_INSTANSI",
    ].includes(item.status)
  ).length;

  const perbaikanDitolak = pengajuanList.filter((item) =>
    [
      "DITOLAK_DOSEN",
      "DITOLAK_ADMIN",
      "DITOLAK_INSTANSI",
    ].includes(item.status)
  ).length;

  const statusLabel: Record<string, string> = {
    MENUNGGU_SCREENING: "Menunggu Screening Dosen",
    DISETUJUI_DOSEN: "Disetujui Dosen",
    DITOLAK_DOSEN: "Ditolak Dosen",
    MENUNGGU_VERIFIKASI_ADMIN: "Menunggu Verifikasi Admin",
    DISETUJUI_ADMIN: "Disetujui Admin",
    DITOLAK_ADMIN: "Ditolak Admin",
    MENUNGGU_KONFIRMASI_INSTANSI: "Menunggu Konfirmasi Instansi",
    DITERIMA_INSTANSI: "Diterima Instansi",
    DITOLAK_INSTANSI: "Ditolak Instansi",
  };

  const statusStyle: Record<string, string> = {
    MENUNGGU_SCREENING:
      "bg-amber-50 text-amber-700 border-amber-200",
    DISETUJUI_DOSEN:
      "bg-green-50 text-green-700 border-green-200",
    DITOLAK_DOSEN:
      "bg-red-50 text-red-700 border-red-200",
    MENUNGGU_VERIFIKASI_ADMIN:
      "bg-amber-50 text-amber-700 border-amber-200",
    DISETUJUI_ADMIN:
      "bg-green-50 text-green-700 border-green-200",
    DITOLAK_ADMIN:
      "bg-red-50 text-red-700 border-red-200",
    MENUNGGU_KONFIRMASI_INSTANSI:
      "bg-amber-50 text-amber-700 border-amber-200",
    DITERIMA_INSTANSI:
      "bg-green-50 text-green-700 border-green-200",
    DITOLAK_INSTANSI:
      "bg-red-50 text-red-700 border-red-200",
  };

  const getTimeline = (item: PengajuanMagang): TimelineStage[] => {
    const status = item.status;

    const stages: TimelineStage[] = [
      {
        title: "Pengajuan Magang",
        description: "Pengajuan berhasil dikirim",
        date: item.tanggal_pengajuan,
      },
      {
        title: "Screening Dosen",
        description: "Menunggu pemeriksaan dosen pembimbing",
      },
      {
        title: "Verifikasi Admin Prodi",
        description: "Menunggu verifikasi administrasi",
      },
      {
        title: "Konfirmasi Instansi",
        description: "Menunggu keputusan perusahaan",
      },
      {
        title: "Konversi SKS",
        description: "Menunggu proses konversi SKS",
      },
      {
        title: "Laporan Magang",
        description: "Menunggu penyelesaian laporan magang",
      },
    ];

    const completedStages = (() => {
      switch (status) {
        case "MENUNGGU_SCREENING":
        case "DITOLAK_DOSEN":
          return 1;

        case "DISETUJUI_DOSEN":
        case "MENUNGGU_VERIFIKASI_ADMIN":
        case "DITOLAK_ADMIN":
          return 2;

        case "DISETUJUI_ADMIN":
        case "MENUNGGU_KONFIRMASI_INSTANSI":
        case "DITOLAK_INSTANSI":
          return 3;

        case "DITERIMA_INSTANSI":
          return 4;

        default:
          return 1;
      }
    })();

    stages[1].description =
      status === "DITOLAK_DOSEN"
        ? "Pengajuan ditolak dosen"
        : status === "MENUNGGU_SCREENING"
          ? "Menunggu pemeriksaan dosen"
          : "Screening dosen disetujui";

    stages[2].description =
      status === "DITOLAK_ADMIN"
        ? "Pengajuan ditolak admin"
        : [
              "DISETUJUI_DOSEN",
              "MENUNGGU_VERIFIKASI_ADMIN",
            ].includes(status)
          ? "Sedang atau menunggu verifikasi"
          : "Verifikasi admin disetujui";

    stages[3].description =
      status === "DITOLAK_INSTANSI"
        ? "Pengajuan ditolak instansi"
        : status === "DITERIMA_INSTANSI"
          ? "Pengajuan diterima instansi"
          : [
                "DISETUJUI_ADMIN",
                "MENUNGGU_KONFIRMASI_INSTANSI",
              ].includes(status)
            ? "Menunggu konfirmasi perusahaan"
            : "Menunggu tahap sebelumnya";

    return stages.map((stage, index) => ({
      ...stage,
      description:
        index === 0
          ? stage.description
          : index < completedStages
            ? stage.description
            : index === completedStages
              ? stage.description
              : "Menunggu tahap sebelumnya",
    }));
  };

  const getCurrentStage = (status: string) => {
    switch (status) {
      case "MENUNGGU_SCREENING":
      case "DITOLAK_DOSEN":
        return 1;

      case "DISETUJUI_DOSEN":
      case "MENUNGGU_VERIFIKASI_ADMIN":
      case "DITOLAK_ADMIN":
        return 2;

      case "DISETUJUI_ADMIN":
      case "MENUNGGU_KONFIRMASI_INSTANSI":
      case "DITOLAK_INSTANSI":
        return 3;

      case "DITERIMA_INSTANSI":
        return 4;

      default:
        return 1;
    }
  };

  const getNotifications = (item: PengajuanMagang) => {
    const screenings = [...(item.screenings || [])].sort(
      (a, b) =>
        new Date(b.tanggal_screening).getTime() -
        new Date(a.tanggal_screening).getTime()
    );

    if (screenings.length > 0) {
      return screenings.map((screening) => {
        const isApproved = screening.hasil === "DISETUJUI";

        return {
          id: screening.id_screening,
          title: screening.id_dosen
            ? isApproved
              ? "Screening disetujui Dosen"
              : "Screening ditolak Dosen"
            : isApproved
              ? "Verifikasi disetujui Admin Prodi"
              : "Verifikasi ditolak Admin Prodi",
          description:
            screening.catatan ||
            (isApproved
              ? "Pengajuan berhasil melewati tahap pemeriksaan."
              : "Pengajuan belum dapat dilanjutkan."),
          date: screening.tanggal_screening,
          color: isApproved ? "bg-green-600" : "bg-red-500",
        };
      });
    }

    const notificationByStatus: Record<
      string,
      {
        title: string;
        description: string;
        color: string;
      }
    > = {
      MENUNGGU_SCREENING: {
        title: "Pengajuan diterima sistem",
        description: "Pengajuan Anda menunggu pemeriksaan dosen pembimbing.",
        color: "bg-blue-600",
      },
      DISETUJUI_DOSEN: {
        title: "Screening disetujui Dosen",
        description: "Pengajuan berhasil melewati tahap screening dosen.",
        color: "bg-green-600",
      },
      DITOLAK_DOSEN: {
        title: "Pengajuan ditolak Dosen",
        description: "Silakan periksa catatan dari dosen pembimbing.",
        color: "bg-red-500",
      },
      MENUNGGU_VERIFIKASI_ADMIN: {
        title: "Menunggu verifikasi Admin Prodi",
        description: "Pengajuan Anda sedang menunggu pemeriksaan administrasi.",
        color: "bg-amber-500",
      },
      DISETUJUI_ADMIN: {
        title: "Verifikasi Admin disetujui",
        description: "Pengajuan Anda diteruskan ke tahap konfirmasi instansi.",
        color: "bg-green-600",
      },
      DITOLAK_ADMIN: {
        title: "Verifikasi Admin ditolak",
        description: "Silakan periksa catatan dari Admin Prodi.",
        color: "bg-red-500",
      },
      MENUNGGU_KONFIRMASI_INSTANSI: {
        title: "Menunggu konfirmasi instansi",
        description: "Instansi sedang mempertimbangkan pengajuan Anda.",
        color: "bg-amber-500",
      },
      DITERIMA_INSTANSI: {
        title: "Pengajuan diterima instansi",
        description: "Selamat! Anda telah diterima untuk mengikuti program magang.",
        color: "bg-green-600",
      },
      DITOLAK_INSTANSI: {
        title: "Pengajuan ditolak instansi",
        description: "Instansi belum dapat menerima pengajuan Anda.",
        color: "bg-red-500",
      },
    };

    const notification = notificationByStatus[item.status];

    return notification
      ? [
          {
            id: item.id_pengajuan,
            ...notification,
            date: item.tanggal_pengajuan,
          },
        ]
      : [];
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f3f6fb]">
        <p className="text-sm text-slate-500">
          Memuat dashboard mahasiswa...
        </p>
      </main>
    );
  }

  if (error || !profile) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#f3f6fb]">
        <p className="text-sm text-red-600">
          {error || "Profil mahasiswa tidak ditemukan."}
        </p>
        <button
          onClick={() => window.location.reload()}
          className="rounded-lg bg-[#0f6fd1] px-5 py-2 text-sm font-semibold text-white"
        >
          Coba Lagi
        </button>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-[#f3f6fb] font-sans text-[#1e293b]">
      {/* HEADER */}
      <header className="sticky top-0 z-30 flex h-[64px] items-center justify-between border-b border-[#e5eaf1] bg-white px-5 md:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0f6fd1] text-sm font-bold text-white">
            S
          </div>
          <div>
            <h1 className="text-[15px] font-bold tracking-wide text-[#0b477f]">
              SIMAGANG
            </h1>
            <p className="text-[10px] text-slate-500">
              Sistem Informasi Layanan Magang
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <p className="text-xs font-semibold text-slate-800">
              {profile.nama}
            </p>
            <p className="text-[11px] text-slate-500">Mahasiswa</p>
          </div>

          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#e6f1fe] text-sm font-bold text-[#0b5cb0]">
            {profile.nama.charAt(0).toUpperCase()}
          </div>

          <button
            onClick={handleLogout}
            className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50"
          >
            Keluar
          </button>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1600px]">
        {/* SIDEBAR */}
        <aside className="sticky top-[64px] hidden h-[calc(100vh-64px)] w-[245px] shrink-0 overflow-y-auto border-r border-[#e5eaf1] bg-white px-4 py-6 lg:block">
          <p className="mb-2 px-2 text-[10px] font-bold tracking-wider text-[#5b6b7e]">
            HALAMAN
          </p>

          <nav className="space-y-1">
            <a
              href="/mahasiswa/dashboard"
              className="flex items-center gap-3 rounded-md bg-[#e6f1fe] px-3 py-2.5 text-xs font-semibold text-[#0b5cb0]"
            >
              <span>▦</span> Dashboard
            </a>
          </nav>

          <p className="mb-2 mt-7 px-2 text-[10px] font-bold tracking-wider text-[#5b6b7e]">
            JENIS LAYANAN
          </p>

          <nav className="space-y-1">
            <a
              href="/mahasiswa/program-magang"
              className="flex items-center gap-3 rounded-md px-3 py-2.5 text-xs text-slate-700 transition hover:bg-slate-50"
            >
              <span>▣</span> Program Magang
            </a>

            <a
              href="/mahasiswa/pengajuan-magang"
              className="flex items-center gap-3 rounded-md px-3 py-2.5 text-xs text-slate-700 transition hover:bg-slate-50"
            >
              <span>▤</span> Pengajuan Magang
            </a>

            <a
              href="#rekomendasi"
              className="flex items-center gap-3 rounded-md px-3 py-2.5 text-xs text-slate-700 transition hover:bg-slate-50"
            >
              <span>✧</span> Rekomendasi Mata Kuliah
            </a>

            <a
              href="#konversi"
              className="flex items-center gap-3 rounded-md px-3 py-2.5 text-xs text-slate-700 transition hover:bg-slate-50"
            >
              <span>▧</span> Konversi SKS
            </a>
          </nav>

          <p className="mb-2 mt-7 px-2 text-[10px] font-bold tracking-wider text-[#5b6b7e]">
            AKUN
          </p>

          <nav>
            <a
              href="#profil"
              className="flex items-center gap-3 rounded-md px-3 py-2.5 text-xs text-slate-700 transition hover:bg-slate-50"
            >
              <span>◉</span> Profil Mahasiswa
            </a>
          </nav>

          <div className="mt-10 rounded-lg border border-[#e5eaf1] bg-[#f8fafc] p-3">
            <p className="text-[11px] font-semibold text-slate-700">
              Pusat Layanan Magang
            </p>
            <p className="mt-1 text-[10px] leading-5 text-slate-500">
              Kelola pengajuan dan pantau proses magang melalui SIMAGANG.
            </p>
          </div>
        </aside>

        {/* MAIN CONTENT */}
        <main className="min-w-0 flex-1 p-4 md:p-7">
          <div className="mx-auto flex max-w-[1200px] flex-col gap-6">
            {/* PAGE TITLE */}
            <section>
              <p className="text-[11px] text-slate-500">
                Layanan Mahasiswa / Magang
              </p>

              <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold text-[#0f172a] md:text-2xl">
                    Layanan Magang / MBKM
                  </h2>
                  <p className="mt-2 max-w-2xl text-xs leading-6 text-[#5b6b7e]">
                    Cari program magang, ajukan permohonan, dan pantau
                    informasi layanan magang Anda dalam satu tempat.
                  </p>
                </div>

                <button
                  onClick={() => router.push("/mahasiswa/program-magang")}
                  className="rounded-lg bg-[#0f6fd1] px-4 py-3 text-xs font-semibold text-white shadow-sm transition hover:bg-[#0b5cb0]"
                >
                  + Lihat Program Magang
                </button>
              </div>
            </section>

            {/* PROFILE SUMMARY */}
            <section
              id="profil"
              className="rounded-[10px] border border-[#e5eaf1] bg-white p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#e6f1fe] text-xl font-bold text-[#0b5cb0]">
                    {profile.nama.charAt(0).toUpperCase()}
                  </div>

                  <div>
                    <p className="text-[11px] text-slate-500">
                      Selamat datang kembali
                    </p>
                    <h3 className="mt-1 text-base font-bold text-slate-900">
                      {profile.nama}
                    </h3>
                    <p className="mt-1 text-[11px] text-slate-500">
                      {welcome}
                    </p>
                  </div>
                </div>

                <span className="rounded-full bg-[#e3f4ea] px-3 py-1.5 text-[10px] font-semibold text-[#17623c]">
                  Mahasiswa Aktif
                </span>
              </div>

              <div className="mt-5 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2 xl:grid-cols-4">
                <div>
                  <p className="text-[10px] text-slate-500">NIM</p>
                  <p className="mt-1 text-xs font-semibold">{profile.nim}</p>
                </div>
                <div>
                  <p className="text-[10px] text-slate-500">Program Studi</p>
                  <p className="mt-1 text-xs font-semibold">{profile.prodi}</p>
                </div>
                <div>
                  <p className="text-[10px] text-slate-500">Angkatan</p>
                  <p className="mt-1 text-xs font-semibold">{profile.angkatan}</p>
                </div>
                <div>
                  <p className="text-[10px] text-slate-500">Dosen Pembimbing</p>
                  <p className="mt-1 text-xs font-semibold">
                    {profile.dosen_pembimbing?.nama || "Belum ditentukan"}
                  </p>
                </div>
              </div>
            </section>

            {/* APPLICATION STATISTICS */}
            <section id="pengajuan">
              <div className="mb-3 flex items-center gap-2">
                <span className="h-4 w-[3px] rounded bg-[#0f6fd1]" />
                <h3 className="text-sm font-bold text-slate-900">
                  Statistik Pengajuan Anda
                </h3>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-[10px] bg-[#17708f] p-4 text-white">
                  <p className="text-xs">Total Pengajuan</p>
                  <p className="mt-2 text-2xl font-bold">
                    {totalPengajuan}
                  </p>
                  <p className="mt-1 text-[10px] text-white/75">
                    Seluruh pengajuan magang Anda
                  </p>
                </div>

                <div className="rounded-[10px] bg-[#2f6fb5] p-4 text-white">
                  <p className="text-xs">Menunggu Screening</p>
                  <p className="mt-2 text-2xl font-bold">
                    {menungguScreening}
                  </p>
                  <p className="mt-1 text-[10px] text-white/75">
                    Menunggu proses screening
                  </p>
                </div>

                <div className="rounded-[10px] bg-[#257d52] p-4 text-white">
                  <p className="text-xs">Disetujui</p>
                  <p className="mt-2 text-2xl font-bold">
                    {disetujui}
                  </p>
                  <p className="mt-1 text-[10px] text-white/75">
                    Pengajuan yang lolos tahap pemeriksaan
                  </p>
                </div>

                <div className="rounded-[10px] bg-[#c0403c] p-4 text-white">
                  <p className="text-xs">Ditolak</p>
                  <p className="mt-2 text-2xl font-bold">
                    {perbaikanDitolak}
                  </p>
                  <p className="mt-1 text-[10px] text-white/75">
                    Pengajuan yang ditolak
                  </p>
                </div>
              </div>
            </section>

            {/* APPLICATION TRACKING */}
            <section className="rounded-[10px] border border-[#e5eaf1] bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-sm font-bold text-slate-900">
                  Pelacakan Status Pengajuan
                </h3>

                <div className="flex items-center gap-2">
                  <label
                    htmlFor="pilih-pengajuan"
                    className="text-xs text-slate-500"
                  >
                    Pengajuan
                  </label>

                  <select
                    id="pilih-pengajuan"
                    value={selectedPengajuanId ?? ""}
                    onChange={(e) =>
                      setSelectedPengajuanId(
                        e.target.value ? Number(e.target.value) : null
                      )
                    }
                    className="max-w-[240px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-700 outline-none focus:border-[#0f6fd1]"
                  >
                    {pengajuanList.map((item) => (
                      <option
                        key={item.id_pengajuan}
                        value={item.id_pengajuan}
                      >
                        {item.program?.nama_program || "Program Magang"} - PGJ-
                        {String(item.id_pengajuan).padStart(6, "0")}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {!selectedPengajuan ? (
                <div className="mt-5 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
                  <p className="text-xs font-medium text-slate-600">
                    Belum ada pengajuan magang untuk dilacak.
                  </p>
                  <button
                    onClick={() => router.push("/mahasiswa/program-magang")}
                    className="mt-3 text-xs font-semibold text-[#0f6fd1] hover:underline"
                  >
                    Cari Program Magang
                  </button>
                </div>
              ) : (
                <>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold text-slate-800">
                        {selectedPengajuan.program?.nama_program ||
                          "Program Magang"}
                      </p>
                      <p className="mt-1 text-[11px] text-slate-500">
                        {selectedPengajuan.program?.instansi?.nama_instansi ||
                          "Instansi tidak tersedia"}
                      </p>
                    </div>

                    <span
                      className={`rounded-full border px-3 py-1 text-[10px] font-semibold ${
                        statusStyle[selectedPengajuan.status] ||
                        "border-slate-200 bg-slate-50 text-slate-600"
                      }`}
                    >
                      {statusLabel[selectedPengajuan.status] ||
                        selectedPengajuan.status.replaceAll("_", " ")}
                    </span>
                  </div>

                  <div className="mt-8 grid grid-cols-3 gap-y-7 md:grid-cols-6">
                    {getTimeline(selectedPengajuan).map((stage, index) => {
                      const currentStage = getCurrentStage(
                        selectedPengajuan.status
                      );

                      const rejected =
                        (selectedPengajuan.status === "DITOLAK_DOSEN" &&
                          index === 1) ||
                        (selectedPengajuan.status === "DITOLAK_ADMIN" &&
                          index === 2) ||
                        (selectedPengajuan.status === "DITOLAK_INSTANSI" &&
                          index === 3);

                      const completed = index < currentStage;
                      const active = index === currentStage;

                      return (
                        <div
                          key={stage.title}
                          className="relative flex flex-col items-center px-1 text-center"
                        >
                          {index < 5 && (
                            <div
                              className={`absolute left-1/2 top-[15px] hidden h-[3px] w-full md:block ${
                                completed
                                  ? "bg-[#27845d]"
                                  : "bg-slate-200"
                              }`}
                            />
                          )}

                          <div
                            className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-semibold ${
                              rejected
                                ? "border-red-500 bg-red-500 text-white"
                                : completed
                                  ? "border-[#27845d] bg-[#27845d] text-white"
                                  : active
                                    ? "border-[#0f6fd1] bg-white text-[#0f6fd1]"
                                    : "border-slate-200 bg-slate-100 text-slate-500"
                            }`}
                          >
                            {rejected
                              ? "×"
                              : completed
                                ? "✓"
                                : index + 1}
                          </div>

                          <p className="mt-3 text-[10px] font-semibold text-slate-800 md:text-[11px]">
                            {stage.title}
                          </p>

                          <p className="mt-1 text-[10px] leading-4 text-slate-500">
                            {rejected
                              ? "Ditolak"
                              : completed
                                ? index === 0
                                  ? formatDate(selectedPengajuan.tanggal_pengajuan)
                                  : "Selesai"
                                : active
                                  ? stage.description
                                  : "Menunggu"}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  <p className="mt-7 border-t border-slate-100 pt-4 text-[10px] text-slate-400">
                    Tanggal pengajuan:{" "}
                    {formatDate(selectedPengajuan.tanggal_pengajuan)}
                  </p>
                </>
              )}
            </section>

            {/* SCREENING & NOTIFICATIONS */}
            <section className="rounded-[10px] border border-[#e5eaf1] bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Hasil Screening & Notifikasi
                  </h3>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Informasi perkembangan dan hasil pemeriksaan pengajuan.
                  </p>
                </div>

                <button
                  onClick={() =>
                    router.push("/mahasiswa/pengajuan-magang")
                  }
                  className="text-xs font-semibold text-[#0f6fd1] hover:underline"
                >
                  Lihat semua
                </button>
              </div>

              {!selectedPengajuan ? (
                <div className="mt-5 rounded-lg border border-dashed border-slate-300 p-5 text-center">
                  <p className="text-xs text-slate-500">
                    Notifikasi akan muncul setelah Anda mengajukan program magang.
                  </p>
                </div>
              ) : (
                <div className="mt-4">
                  <p className="mb-3 text-[11px] font-semibold text-slate-700">
                    {selectedPengajuan.program?.nama_program ||
                      "Program Magang"}
                  </p>

                  {getNotifications(selectedPengajuan).length === 0 ? (
                    <p className="rounded-lg bg-slate-50 p-4 text-xs text-slate-500">
                      Belum ada hasil screening atau notifikasi untuk pengajuan ini.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {getNotifications(selectedPengajuan).map(
                        (notification) => (
                          <div
                            key={notification.id}
                            className="flex gap-3 py-4 first:pt-1 last:pb-1"
                          >
                            <span
                              className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${notification.color}`}
                            />

                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-semibold text-slate-800">
                                {notification.title}
                              </p>
                              <p className="mt-1 text-xs leading-5 text-slate-600">
                                {notification.description}
                              </p>
                              <p className="mt-1 text-[10px] text-slate-400">
                                {formatDate(notification.date)}
                              </p>
                            </div>
                          </div>
                        )
                      )}
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* AVAILABLE INTERNSHIP PROGRAMS */}
            <section className="rounded-[10px] border border-[#e5eaf1] bg-white p-5 shadow-sm">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Program Magang Tersedia
                  </h3>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Program aktif yang telah disetujui administrator.
                  </p>
                </div>

                <button
                  onClick={() => router.push("/mahasiswa/program-magang")}
                  className="text-xs font-bold text-[#0b5cb0] hover:underline"
                >
                  More →
                </button>
              </div>

              {programs.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
                  Belum ada program magang tersedia.
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {programs.slice(0, 3).map((program) => (
                    <article
                      key={program.id_program}
                      className="flex flex-col rounded-lg border border-[#e5eaf1] p-4 transition hover:border-[#9cc7f3]"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="rounded-full bg-[#e3f4ea] px-2.5 py-1 text-[10px] font-semibold text-[#17623c]">
                          {program.status_program}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          Program #{program.id_program}
                        </span>
                      </div>

                      <h4 className="mt-3 text-sm font-bold text-slate-900">
                        {program.nama_program}
                      </h4>

                      <p className="mt-1 text-[11px] font-medium text-[#0b5cb0]">
                        {program.instansi?.nama_instansi || "Instansi"}
                      </p>

                      <p className="mt-3 line-clamp-3 text-[11px] leading-5 text-slate-600">
                        {program.deskripsi_pekerjaan}
                      </p>

                      <div className="mt-4 border-t border-slate-100 pt-3">
                        <p className="text-[10px] text-slate-500">
                          Periode Magang
                        </p>
                        <p className="mt-1 text-[11px] font-medium text-slate-700">
                          {formatDate(program.periode_mulai)} –{" "}
                          {formatDate(program.periode_selesai)}
                        </p>
                      </div>

                      <button
                        onClick={() =>
                          router.push(
                            `/mahasiswa/program-magang/${program.id_program}`
                          )
                        }
                        className="mt-4 w-full rounded-lg border border-[#0f6fd1] py-2.5 text-[11px] font-semibold text-[#0f6fd1] transition hover:bg-[#e6f1fe]"
                      >
                        Lihat Program
                      </button>
                    </article>
                  ))}
                </div>
              )}

              <div className="mt-5 border-t border-slate-100 pt-4 text-center">
                <button
                  onClick={() => router.push("/mahasiswa/program-magang")}
                  className="rounded-lg bg-[#0f6fd1] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#0b5cb0]"
                >
                  More — Lihat Semua Program Magang
                </button>
              </div>
            </section>

            {/* NEXT STEPS */}
            <section>
              <h3 className="mb-3 text-sm font-bold text-slate-900">
                Tahap Setelah Diterima
              </h3>

              <div className="grid gap-4 md:grid-cols-2">
                <div
                  id="rekomendasi"
                  className="rounded-[10px] border border-[#e5eaf1] bg-white p-5 shadow-sm"
                >
                  <h4 className="text-xs font-bold text-slate-900">
                    Rekomendasi Mata Kuliah dan CPMK
                  </h4>
                  <p className="mt-2 text-[11px] leading-5 text-slate-500">
                    Gunakan rekomendasi AI untuk mencocokkan pekerjaan magang
                    dengan mata kuliah dan CPMK.
                  </p>
                  <button
                    onClick={() =>
                      router.push("/mahasiswa/rekomendasi-ai")
                    }
                    className="mt-4 rounded-lg border border-[#0f6fd1] px-4 py-2.5 text-[11px] font-semibold text-[#0f6fd1] hover:bg-[#e6f1fe]"
                  >
                    Rekomendasi Mata Kuliah (AI)
                  </button>
                </div>

                <div
                  id="konversi"
                  className="rounded-[10px] border border-[#e5eaf1] bg-white p-5 shadow-sm"
                >
                  <h4 className="text-xs font-bold text-slate-900">
                    Pengajuan Konversi / Rekognisi SKS
                  </h4>
                  <p className="mt-2 text-[11px] leading-5 text-slate-500">
                    Ajukan konversi mata kuliah berdasarkan hasil kegiatan
                    magang yang telah disetujui.
                  </p>
                  <span className="mt-4 inline-block rounded-lg bg-slate-100 px-4 py-2.5 text-[11px] font-semibold text-slate-500">
                    Menunggu integrasi
                  </span>
                </div>
              </div>
            </section>

            {/* FOOTER */}
            <footer className="border-t border-[#e5eaf1] py-5 text-center text-[10px] text-slate-500">
              SIMAGANG — Sistem Informasi Layanan Magang
            </footer>
          </div>
        </main>
      </div>
    </div>
  );
}
