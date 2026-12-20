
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

interface ScreeningReguler {
  id_screening: number;
  id_dosen: number | null;
  id_admin: number | null;
  tanggal_screening: string;
  hasil: string;
  catatan: string | null;
}

interface ScreeningMandiri {
  id_screening_mandiri: number;
  tahap: string;
  hasil: string;
  catatan: string | null;
  tanggal_screening: string;
}

interface PengajuanReguler {
  id_pengajuan: number;
  id_mahasiswa: number;
  id_program: number;
  id_dosen: number | null;
  tanggal_pengajuan: string;
  created_at?: string;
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
  screenings?: ScreeningReguler[];
}

interface PengajuanMandiri {
  id_pengajuan_mandiri: number;
  id_mahasiswa: number;
  nama_instansi: string;
  alamat_instansi: string;
  website_instansi: string | null;
  email_instansi: string | null;
  nama_posisi: string;
  deskripsi_pekerjaan: string | null;
  periode_mulai: string;
  periode_selesai: string;
  catatan_mahasiswa: string | null;
  id_dosen: number | null;
  status: string;
  created_at: string;
  screening?: ScreeningMandiri[];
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

interface PengajuanResponse<T> {
  success: boolean;
  total: number;
  data: T[];
}

interface TrackingItem {
  id: string;
  jenis: "REGULER" | "MANDIRI";
  nama: string;
  instansi: string;
  tanggal: string;
  status: string;
  detailUrl: string;
}

interface ProgressStep {
  title: string;
}

interface ProgressConfig {
  steps: ProgressStep[];
  currentStep: number;
  rejectedStep: number | null;
}

const statusLabel: Record<string, string> = {
  MENUNGGU_SCREENING: "Menunggu Screening Dosen",
  DISETUJUI_DOSEN: "Disetujui Dosen",
  DITOLAK_DOSEN: "Ditolak Dosen",
  PERLU_PERBAIKAN_DOSEN: "Perlu Perbaikan Dosen",

  MENUNGGU_VERIFIKASI_ADMIN: "Menunggu Verifikasi Admin",
  DISETUJUI_ADMIN: "Disetujui Admin",
  DITOLAK_ADMIN: "Ditolak Admin",
  PERLU_REVISI_ADMIN: "Perlu Revisi Admin",

  MENUNGGU_SCREENING_DOSEN: "Menunggu Screening Dosen",
  PERLU_REVISI_DOSEN: "Perlu Revisi Dosen",

  MENUNGGU_KONFIRMASI_INSTANSI: "Menunggu Konfirmasi Instansi",
  DITERIMA_INSTANSI: "Diterima Instansi",
  DITOLAK_INSTANSI: "Ditolak Instansi",
  SELESAI: "Selesai",
};

function getStatusLabel(status: string) {
  return (
    statusLabel[status] ||
    status.replaceAll("_", " ").toLowerCase().replace(/\b\w/g, (char) =>
      char.toUpperCase()
    )
  );
}

function getStatusStyle(status: string) {
  if (status.includes("DITOLAK")) {
    return "border-red-200 bg-red-50 text-red-700";
  }

  if (status.includes("PERLU_REVISI") || status.includes("PERBAIKAN")) {
    return "border-orange-200 bg-orange-50 text-orange-700";
  }

  if (status.includes("DISETUJUI") || status.includes("DITERIMA")) {
    return "border-green-200 bg-green-50 text-green-700";
  }

  return "border-amber-200 bg-amber-50 text-amber-700";
}

function formatDate(date?: string) {
  if (!date) return "-";

  const parsedDate = new Date(
    date.length === 10 ? `${date}T00:00:00` : date
  );

  if (Number.isNaN(parsedDate.getTime())) return "-";

  return parsedDate.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

// Mengatur tahapan progress berdasarkan jenis dan status pengajuan.
function getProgressConfig(item: TrackingItem): ProgressConfig {
  if (item.jenis === "REGULER") {
    const steps: ProgressStep[] = [
      { title: "Pengajuan Magang" },
      { title: "Screening Dosen" },
      { title: "Verifikasi Admin Prodi" },
      { title: "Konfirmasi Instansi" },
      { title: "Konversi SKS" },
      { title: "Laporan Magang" },
    ];

    let currentStep = 0;
    let rejectedStep: number | null = null;

    switch (item.status) {
      case "MENUNGGU_SCREENING":
        currentStep = 0;
        break;

      case "DISETUJUI_DOSEN":
      case "MENUNGGU_VERIFIKASI_ADMIN":
        currentStep = 1;
        break;

      case "PERLU_PERBAIKAN_DOSEN":
        currentStep = 1;
        break;

      case "DITOLAK_DOSEN":
        currentStep = 1;
        rejectedStep = 1;
        break;

      case "DISETUJUI_ADMIN":
      case "MENUNGGU_KONFIRMASI_INSTANSI":
        currentStep = 2;
        break;

      case "DITOLAK_ADMIN":
        currentStep = 2;
        rejectedStep = 2;
        break;

      case "DITERIMA_INSTANSI":
        currentStep = 3;
        break;

      case "DITOLAK_INSTANSI":
        currentStep = 3;
        rejectedStep = 3;
        break;

      default:
        if (item.status.includes("KONVERSI")) currentStep = 4;
        if (item.status.includes("LAPORAN")) currentStep = 5;

        if (
          item.status.includes("SELESAI") ||
          item.status.includes("DITUNTASKAN")
        ) {
          currentStep = 5;
        }
    }

    return { steps, currentStep, rejectedStep };
  }

  const steps: ProgressStep[] = [
    { title: "Pengajuan Mandiri" },
    { title: "Verifikasi Admin" },
    { title: "Screening Dosen" },
    { title: "Selesai" },
  ];

  let currentStep = 0;
  let rejectedStep: number | null = null;

  switch (item.status) {
    case "MENUNGGU_VERIFIKASI_ADMIN":
      currentStep = 0;
      break;

    case "PERLU_REVISI_ADMIN":
      currentStep = 1;
      break;

    case "DISETUJUI_ADMIN":
    case "MENUNGGU_SCREENING_DOSEN":
      currentStep = 1;
      break;

    case "DITOLAK_ADMIN":
      currentStep = 1;
      rejectedStep = 1;
      break;

    case "PERLU_REVISI_DOSEN":
      currentStep = 2;
      break;

    case "DISETUJUI_DOSEN":
    case "MENUNGGU_KONFIRMASI_INSTANSI":
      currentStep = 2;
      break;

    case "DITOLAK_DOSEN":
      currentStep = 2;
      rejectedStep = 2;
      break;

    case "DITERIMA_INSTANSI":
    case "SELESAI":
      currentStep = 3;
      break;

    default:
      currentStep = 0;
  }

  return { steps, currentStep, rejectedStep };
}

export default function MahasiswaDashboard() {
  const router = useRouter();

  const [profile, setProfile] = useState<MahasiswaProfile | null>(null);
  const [welcome, setWelcome] = useState("");
  const [programs, setPrograms] = useState<ProgramMagang[]>([]);
  const [pengajuanReguler, setPengajuanReguler] = useState<PengajuanReguler[]>([]);
  const [pengajuanMandiri, setPengajuanMandiri] = useState<PengajuanMandiri[]>([]);
  const [selectedTrackingId, setSelectedTrackingId] = useState("");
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
          regulerResult,
          mandiriResult,
        ] = await Promise.all([
          api.get<DashboardResponse>("/mahasiswa/dashboard"),
          api.get<ProfileResponse>("/mahasiswa/profile"),
          api.get<ProgramResponse>("/program-magang"),
          api.get<PengajuanResponse<PengajuanReguler>>(
            "/mahasiswa/pengajuan-magang"
          ),
          api.get<PengajuanResponse<PengajuanMandiri>>(
            "/mahasiswa/pengajuan-magang-mandiri"
          ),
        ]);

        setWelcome(dashboard.message);
        setProfile(profileResult.data);
        setPrograms(programResult.data || []);
        setPengajuanReguler(regulerResult.data || []);
        setPengajuanMandiri(mandiriResult.data || []);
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

  // Gabungkan data reguler dan mandiri untuk tampilan dashboard.
  const trackingList = useMemo<TrackingItem[]>(() => {
    const reguler: TrackingItem[] = pengajuanReguler.map((item) => ({
      id: `REG-${item.id_pengajuan}`,
      jenis: "REGULER",
      nama: item.program?.nama_program || "Program Magang",
      instansi: item.program?.instansi?.nama_instansi || "-",
      tanggal: item.tanggal_pengajuan || item.created_at || "",
      status: item.status,
      detailUrl: "/mahasiswa/pengajuan-magang",
    }));

    const mandiri: TrackingItem[] = pengajuanMandiri.map((item) => ({
      id: `MAN-${item.id_pengajuan_mandiri}`,
      jenis: "MANDIRI",
      nama: item.nama_posisi,
      instansi: item.nama_instansi,
      tanggal: item.created_at,
      status: item.status,
      detailUrl: `/mahasiswa/pengajuan-magang-mandiri/${item.id_pengajuan_mandiri}`,
    }));

    return [...reguler, ...mandiri].sort(
      (a, b) =>
        new Date(b.tanggal).getTime() - new Date(a.tanggal).getTime()
    );
  }, [pengajuanReguler, pengajuanMandiri]);

  // Pengajuan yang sedang dipilih untuk progress bar.
  const selectedTracking =
    trackingList.find((item) => item.id === selectedTrackingId) ||
    trackingList[0] ||
    null;

  const progressConfig = selectedTracking
    ? getProgressConfig(selectedTracking)
    : null;

  const totalPengajuan = trackingList.length;

  const menungguScreening = trackingList.filter((item) =>
    item.status.includes("MENUNGGU")
  ).length;

  const disetujui = trackingList.filter((item) =>
    ["DISETUJUI", "DITERIMA"].some((keyword) =>
      item.status.includes(keyword)
    )
  ).length;

  const perbaikanDitolak = trackingList.filter(
    (item) =>
      item.status.includes("DITOLAK") ||
      item.status.includes("PERLU_REVISI") ||
      item.status.includes("PERBAIKAN")
  ).length;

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
              <span>▤</span> Pengajuan Magang Reguler
            </a>

            <a
              href="/mahasiswa/pengajuan-magang-mandiri"
              className="flex items-center gap-3 rounded-md px-3 py-2.5 text-xs text-slate-700 transition hover:bg-slate-50"
            >
              <span>✧</span> Pengajuan Magang Mandiri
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
                    seluruh perkembangan pengajuan Anda dalam satu tempat.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() =>
                      router.push("/mahasiswa/pengajuan-magang-mandiri")
                    }
                    className="rounded-lg border border-[#0f6fd1] px-4 py-3 text-xs font-semibold text-[#0f6fd1] transition hover:bg-[#e6f1fe]"
                  >
                    + Magang Mandiri
                  </button>

                  <button
                    onClick={() => router.push("/mahasiswa/program-magang")}
                    className="rounded-lg bg-[#0f6fd1] px-4 py-3 text-xs font-semibold text-white shadow-sm transition hover:bg-[#0b5cb0]"
                  >
                    + Lihat Program Magang
                  </button>
                </div>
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
                  Statistik Seluruh Pengajuan
                </h3>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-[10px] bg-[#17708f] p-4 text-white">
                  <p className="text-xs">Total Pengajuan</p>
                  <p className="mt-2 text-2xl font-bold">{totalPengajuan}</p>
                  <p className="mt-1 text-[10px] text-white/75">
                    Reguler dan mandiri
                  </p>
                </div>

                <div className="rounded-[10px] bg-[#2f6fb5] p-4 text-white">
                  <p className="text-xs">Menunggu Proses</p>
                  <p className="mt-2 text-2xl font-bold">{menungguScreening}</p>
                  <p className="mt-1 text-[10px] text-white/75">
                    Menunggu pemeriksaan
                  </p>
                </div>

                <div className="rounded-[10px] bg-[#257d52] p-4 text-white">
                  <p className="text-xs">Disetujui / Diterima</p>
                  <p className="mt-2 text-2xl font-bold">{disetujui}</p>
                  <p className="mt-1 text-[10px] text-white/75">
                    Pengajuan yang lolos tahap
                  </p>
                </div>

                <div className="rounded-[10px] bg-[#c0403c] p-4 text-white">
                  <p className="text-xs">Ditolak / Perlu Perbaikan</p>
                  <p className="mt-2 text-2xl font-bold">{perbaikanDitolak}</p>
                  <p className="mt-1 text-[10px] text-white/75">
                    Memerlukan tindak lanjut
                  </p>
                </div>
              </div>
            </section>

            {/* DYNAMIC PROGRESS BAR */}
            <section className="rounded-[10px] border border-[#e5eaf1] bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Progres Pengajuan Magang
                  </h3>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Pilih pengajuan untuk melihat perkembangan setiap tahap.
                  </p>
                </div>

                {selectedTracking && (
                  <div className="w-full sm:w-[300px]">
                    <label
                      htmlFor="pilih-pengajuan"
                      className="mb-1.5 block text-[10px] font-semibold text-slate-600"
                    >
                      PILIH PENGAJUAN
                    </label>

                    <select
                      id="pilih-pengajuan"
                      value={selectedTracking.id}
                      onChange={(e) => setSelectedTrackingId(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-700 outline-none transition focus:border-[#0f6fd1]"
                    >
                      {trackingList.map((item) => (
                        <option key={item.id} value={item.id}>
                          [{item.jenis}] {item.nama} — {item.id}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {!selectedTracking || !progressConfig ? (
                <div className="mt-5 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
                  <p className="text-xs font-medium text-slate-600">
                    Belum ada progres pengajuan.
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Ajukan magang terlebih dahulu untuk melihat tahapan prosesnya.
                  </p>
                </div>
              ) : (
                <>
                  <div className="mt-5 flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                        selectedTracking.jenis === "REGULER"
                          ? "bg-blue-50 text-blue-700"
                          : "bg-purple-50 text-purple-700"
                      }`}
                    >
                      {selectedTracking.jenis}
                    </span>

                    <span className="text-xs font-semibold text-slate-800">
                      {selectedTracking.nama}
                    </span>

                    <span className="text-[10px] text-slate-400">
                      {selectedTracking.id}
                    </span>
                  </div>

                  <div
                    className={`mt-7 grid gap-y-7 ${
                      selectedTracking.jenis === "REGULER"
                        ? "grid-cols-2 sm:grid-cols-3 md:grid-cols-6"
                        : "grid-cols-2 sm:grid-cols-4"
                    }`}
                  >
                    {progressConfig.steps.map((step, index) => {
                      const isRejected =
                        progressConfig.rejectedStep === index;

                      const isCompleted =
                        index < progressConfig.currentStep && !isRejected;

                      const isActive =
                        index === progressConfig.currentStep && !isRejected;

                      const isLast =
                        index === progressConfig.steps.length - 1;

                      return (
                        <div
                          key={`${selectedTracking.id}-${step.title}`}
                          className="relative flex flex-col items-center text-center"
                        >
                          {!isLast && (
                            <div
                              className={`absolute left-[50%] top-4 hidden h-[2px] w-full md:block ${
                                index < progressConfig.currentStep
                                  ? "bg-green-500"
                                  : "bg-slate-200"
                              }`}
                            />
                          )}

                          <div
                            className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-bold ${
                              isRejected
                                ? "border-red-500 bg-red-500 text-white"
                                : isCompleted
                                ? "border-green-500 bg-green-500 text-white"
                                : isActive
                                ? "border-[#0f6fd1] bg-white text-[#0f6fd1]"
                                : "border-slate-200 bg-white text-slate-400"
                            }`}
                          >
                            {isRejected
                              ? "×"
                              : isCompleted
                              ? "✓"
                              : index + 1}
                          </div>

                          <p
                            className={`mt-2 max-w-[115px] text-[10px] font-semibold leading-4 ${
                              isRejected
                                ? "text-red-600"
                                : isCompleted
                                ? "text-green-700"
                                : isActive
                                ? "text-[#0f6fd1]"
                                : "text-slate-400"
                            }`}
                          >
                            {step.title}
                          </p>

                          <p className="mt-1 text-[9px] text-slate-400">
                            {isRejected
                              ? "Ditolak"
                              : isCompleted
                              ? "Selesai"
                              : isActive
                              ? "Dalam proses"
                              : "Menunggu"}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  {progressConfig.rejectedStep !== null && (
                    <div className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3">
                      <p className="text-[11px] font-semibold text-red-700">
                        Pengajuan ditolak pada tahap{" "}
                        {progressConfig.steps[progressConfig.rejectedStep].title}.
                      </p>
                      <p className="mt-1 text-[10px] text-red-600">
                        Silakan periksa catatan pemeriksaan pada detail pengajuan.
                      </p>
                    </div>
                  )}

                  <div className="mt-5 border-t border-slate-100 pt-4">
                    <p className="text-[10px] text-slate-500">
                      Status saat ini
                    </p>
                    <p className="mt-1 text-xs font-semibold text-slate-800">
                      {getStatusLabel(selectedTracking.status)}
                    </p>
                  </div>
                </>
              )}
            </section>

            {/* COMBINED TRACKING TABLE */}
            <section className="rounded-[10px] border border-[#e5eaf1] bg-white p-5 shadow-sm">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Pelacakan Status Pengajuan
                  </h3>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Daftar gabungan pengajuan magang reguler dan mandiri.
                  </p>
                </div>

                <span className="rounded-full bg-[#e6f1fe] px-3 py-1.5 text-[10px] font-semibold text-[#0b5cb0]">
                  {totalPengajuan} Pengajuan
                </span>
              </div>

              {trackingList.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
                  <p className="text-xs font-medium text-slate-600">
                    Belum ada pengajuan magang.
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Anda dapat memilih program reguler atau mengajukan magang mandiri.
                  </p>

                  <div className="mt-4 flex flex-wrap justify-center gap-2">
                    <button
                      onClick={() => router.push("/mahasiswa/program-magang")}
                      className="rounded-lg bg-[#0f6fd1] px-4 py-2.5 text-[11px] font-semibold text-white"
                    >
                      Cari Program Reguler
                    </button>
                    <button
                      onClick={() =>
                        router.push("/mahasiswa/pengajuan-magang-mandiri")
                      }
                      className="rounded-lg border border-[#0f6fd1] px-4 py-2.5 text-[11px] font-semibold text-[#0f6fd1]"
                    >
                      Ajukan Magang Mandiri
                    </button>
                  </div>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[760px] border-collapse text-left">
                    <thead>
                      <tr className="border-y border-slate-100 bg-slate-50">
                        <th className="px-4 py-3 text-[10px] font-semibold text-slate-500">
                          JENIS
                        </th>
                        <th className="px-4 py-3 text-[10px] font-semibold text-slate-500">
                          PROGRAM / POSISI
                        </th>
                        <th className="px-4 py-3 text-[10px] font-semibold text-slate-500">
                          INSTANSI
                        </th>
                        <th className="px-4 py-3 text-[10px] font-semibold text-slate-500">
                          TANGGAL
                        </th>
                        <th className="px-4 py-3 text-[10px] font-semibold text-slate-500">
                          STATUS
                        </th>
                        <th className="px-4 py-3 text-[10px] font-semibold text-slate-500">
                          DETAIL
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {trackingList.map((item) => (
                        <tr
                          key={item.id}
                          className="border-b border-slate-100 transition hover:bg-slate-50"
                        >
                          <td className="px-4 py-4">
                            <span
                              className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                                item.jenis === "REGULER"
                                  ? "bg-blue-50 text-blue-700"
                                  : "bg-purple-50 text-purple-700"
                              }`}
                            >
                              {item.jenis}
                            </span>
                          </td>

                          <td className="px-4 py-4">
                            <p className="text-xs font-semibold text-slate-800">
                              {item.nama}
                            </p>
                            <p className="mt-1 text-[10px] text-slate-400">
                              {item.id}
                            </p>
                          </td>

                          <td className="px-4 py-4 text-xs text-slate-600">
                            {item.instansi}
                          </td>

                          <td className="px-4 py-4 text-xs text-slate-600">
                            {formatDate(item.tanggal)}
                          </td>

                          <td className="px-4 py-4">
                            <span
                              className={`inline-block rounded-full border px-2.5 py-1 text-[10px] font-semibold ${getStatusStyle(
                                item.status
                              )}`}
                            >
                              {getStatusLabel(item.status)}
                            </span>
                          </td>

                          <td className="px-4 py-4">
                            <button
                              onClick={() => router.push(item.detailUrl)}
                              className="text-[11px] font-semibold text-[#0f6fd1] hover:underline"
                            >
                              Lihat Detail →
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-slate-100 pt-4">
                <p className="text-[10px] text-slate-400">
                  <span className="font-semibold text-blue-700">Reguler:</span>{" "}
                  Melalui katalog program SIMAGANG.
                </p>
                <p className="text-[10px] text-slate-400">
                  <span className="font-semibold text-purple-700">Mandiri:</span>{" "}
                  Melalui perusahaan yang ditemukan mahasiswa.
                </p>
              </div>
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
