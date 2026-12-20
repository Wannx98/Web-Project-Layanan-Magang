"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { api, getAuthToken, removeAuthToken } from "../../../lib/api";

type ApiResponse<T> = {
  message?: string;
  total?: number;
  data: T;
};

interface DosenProfile {
  id_dosen: number;
  nidn: string;
  nama: string;
  email: string;
}

interface DokumenPengajuan {
  id_dokumen: number;
  nama_dokumen: string;
  jenis_dokumen?: string;
  file_path?: string;
  path_file?: string;
  url_file?: string;
}

interface Mahasiswa {
  id_mahasiswa: number;
  nim: string;
  nama: string;
  email?: string;
  prodi?: string;
  angkatan?: number;
}

interface Instansi {
  nama_instansi: string;
}

interface ProgramMagang {
  id_program: number;
  nama_program: string;
  periode_mulai?: string;
  periode_selesai?: string;
  instansi?: Instansi;
}

interface Screening {
  id_screening?: number;
  hasil: string;
  catatan?: string;
  tanggal_screening?: string;
}

interface PengajuanMagang {
  id_pengajuan: number;
  tanggal_pengajuan: string;
  status: string;
  catatan_mahasiswa?: string;
  mahasiswa: Mahasiswa;
  program?: ProgramMagang;
  dokumen_pengajuans?: DokumenPengajuan[];
  screenings?: Screening[];
}

interface MataKuliah {
  id_mk: number;
  kode_mk: string;
  nama_mk: string;
  sks: number;
  semester: number | null;
  prodi: string;
  status_data: string;
  cpmks_count?: number;
}

interface Cpmk {
  id_cpmk: number;
  id_mk: number;
  id_dosen_pengaju: number;
  kode_cpmk: string;
  deskripsi: string;
  status_data: "DRAFT" | "TERVERIFIKASI" | "DITOLAK";
  catatan_admin?: string;
  mata_kuliah?: MataKuliah;
  admin_pemeriksa?: {
    nama: string;
  };
}

type Tab = "screening" | "cpmk" | "mahasiswa";

const STATUS_SCREENING: Record<string, string> = {
  MENUNGGU_SCREENING: "Menunggu Screening",
  PERLU_PERBAIKAN_DOSEN: "Perlu Perbaikan",
  DISETUJUI_DOSEN: "Disetujui Dosen",
  DITOLAK_DOSEN: "Ditolak Dosen",
  MENUNGGU_VERIFIKASI_ADMIN: "Menunggu Admin",
  DISETUJUI_ADMIN: "Disetujui Admin",
  DITOLAK_ADMIN: "Ditolak Admin",
  MENUNGGU_KONFIRMASI_INSTANSI: "Menunggu Instansi",
  DITERIMA_INSTANSI: "Diterima Instansi",
  DITOLAK_INSTANSI: "Ditolak Instansi",
};

function formatDate(value?: string) {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function getInitials(name?: string) {
  return (name || "Dosen")
    .split(" ")
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
}

function screeningLabel(status: string) {
  return STATUS_SCREENING[status] || status.replaceAll("_", " ");
}

function statusClass(status: string) {
  if (
    status === "MENUNGGU_SCREENING" ||
    status === "PERLU_PERBAIKAN_DOSEN"
  ) {
    return status === "PERLU_PERBAIKAN_DOSEN"
      ? "bg-orange-50 text-orange-700"
      : "bg-amber-50 text-amber-700";
  }

  if (status.includes("DITOLAK")) {
    return "bg-red-50 text-red-700";
  }

  if (status.includes("DISETUJUI") || status === "DITERIMA_INSTANSI") {
    return "bg-green-50 text-green-700";
  }

  return "bg-blue-50 text-blue-700";
}

function cpmkStatusClass(status: string) {
  if (status === "TERVERIFIKASI") {
    return "bg-green-50 text-green-700";
  }

  if (status === "DITOLAK") {
    return "bg-red-50 text-red-700";
  }

  return "bg-amber-50 text-amber-700";
}

/**
 * Membuat URL dokumen dari URL backend.
 * NEXT_PUBLIC_API_URL umumnya berisi http://127.0.0.1:8000/api
 */
function getDocumentUrl(path?: string) {
  if (!path) return null;

  if (/^https?:\/\//i.test(path)) {
    return path;
  }

  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
  const backendUrl = apiUrl
    .replace(/\/api\/?$/, "")
    .replace(/\/+$/, "");

  if (!backendUrl) {
    return null;
  }

  const cleanPath = path.replace(/^\/+/, "");

  return `${backendUrl}/storage/${cleanPath}`;
}

export default function DosenDashboardPage() {
  const router = useRouter();

  const [tab, setTab] = useState<Tab>("screening");
  const [profile, setProfile] = useState<DosenProfile | null>(null);
  const [pengajuan, setPengajuan] = useState<PengajuanMagang[]>([]);
  const [mahasiswaBimbingan, setMahasiswaBimbingan] = useState<Mahasiswa[]>([]);
  const [mataKuliah, setMataKuliah] = useState<MataKuliah[]>([]);
  const [cpmks, setCpmks] = useState<Cpmk[]>([]);

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("SEMUA");
  const [searchMahasiswa, setSearchMahasiswa] = useState("");

  const [catatanScreening, setCatatanScreening] = useState("");
  const [catatanCpmk, setCatatanCpmk] = useState("");
  const [kodeCpmk, setKodeCpmk] = useState("");
  const [deskripsiCpmk, setDeskripsiCpmk] = useState("");
  const [selectedMk, setSelectedMk] = useState("");

  const [editingCpmk, setEditingCpmk] = useState<number | null>(null);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadData = useCallback(async () => {
    if (!getAuthToken()) {
      router.replace("/login");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const [
        profileRes,
        pengajuanRes,
        mahasiswaRes,
        mkRes,
        cpmkRes,
      ] = await Promise.all([
        api.get<ApiResponse<DosenProfile>>("/dosen/profile"),
        api.get<ApiResponse<PengajuanMagang[]>>("/dosen/pengajuan-magang"),
        api.get<ApiResponse<Mahasiswa[]>>("/dosen/mahasiswa-bimbingan"),
        api.get<ApiResponse<MataKuliah[]>>("/dosen/mata-kuliah"),
        api.get<ApiResponse<Cpmk[]>>("/dosen/cpmk"),
      ]);

      setProfile(profileRes.data);
      setPengajuan(pengajuanRes.data || []);
      setMahasiswaBimbingan(mahasiswaRes.data || []);
      setMataKuliah(mkRes.data || []);
      setCpmks(cpmkRes.data || []);

      setSelectedId((current) => {
        const list = pengajuanRes.data || [];

        if (current && list.some((item) => item.id_pengajuan === current)) {
          return current;
        }

        return list[0]?.id_pengajuan ?? null;
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal mengambil data dashboard."
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const selectedPengajuan = useMemo(
    () => pengajuan.find((item) => item.id_pengajuan === selectedId) || null,
    [pengajuan, selectedId]
  );

  const filteredPengajuan = useMemo(() => {
    const keyword = search.toLowerCase().trim();

    return pengajuan.filter((item) => {
      const nama = item.mahasiswa?.nama || "";
      const nim = item.mahasiswa?.nim || "";
      const program = item.program?.nama_program || "";

      const matchSearch =
        !keyword ||
        `${nama} ${nim} ${program}`.toLowerCase().includes(keyword);

      const matchStatus =
        filterStatus === "SEMUA" || item.status === filterStatus;

      return matchSearch && matchStatus;
    });
  }, [pengajuan, search, filterStatus]);

  const filteredMahasiswa = useMemo(() => {
    const keyword = searchMahasiswa.toLowerCase().trim();

    return mahasiswaBimbingan.filter((item) => {
      return (
        !keyword ||
        `${item.nama} ${item.nim} ${item.prodi || ""}`
          .toLowerCase()
          .includes(keyword)
      );
    });
  }, [mahasiswaBimbingan, searchMahasiswa]);

  const pendingCount = pengajuan.filter(
    (item) => item.status === "MENUNGGU_SCREENING"
  ).length;

  const repairCount = pengajuan.filter(
    (item) => item.status === "PERLU_PERBAIKAN_DOSEN"
  ).length;

  const approvedCount = pengajuan.filter(
    (item) => item.status === "DISETUJUI_DOSEN"
  ).length;

  const rejectedCount = pengajuan.filter(
    (item) => item.status === "DITOLAK_DOSEN"
  ).length;

  const draftCount = cpmks.filter(
    (item) => item.status_data === "DRAFT"
  ).length;

  const verifiedCount = cpmks.filter(
    (item) => item.status_data === "TERVERIFIKASI"
  ).length;

  const handleLogout = () => {
    removeAuthToken();
    router.replace("/login");
  };

  const handleScreening = async (
    id: number,
    hasil: "DISETUJUI" | "DITOLAK" | "PERLU_PERBAIKAN"
  ) => {
    if (
      (hasil === "DITOLAK" || hasil === "PERLU_PERBAIKAN") &&
      !catatanScreening.trim()
    ) {
      setError(
        hasil === "PERLU_PERBAIKAN"
          ? "Catatan perbaikan wajib diisi."
          : "Isi alasan penolakan terlebih dahulu."
      );
      return;
    }

    const konfirmasi = {
      DISETUJUI: "Yakin ingin menyetujui pengajuan mahasiswa ini?",
      DITOLAK: "Yakin ingin menolak pengajuan mahasiswa ini?",
      PERLU_PERBAIKAN:
        "Yakin ingin meminta mahasiswa memperbaiki pengajuannya?",
    }[hasil];

    if (!window.confirm(konfirmasi)) return;

    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const result = await api.put<ApiResponse<unknown>>(
        `/dosen/pengajuan-magang/${id}/screening`,
        {
          hasil,
          catatan: catatanScreening.trim() || null,
        }
      );

      setSuccess(result.message || "Keputusan screening berhasil disimpan.");
      setCatatanScreening("");

      await loadData();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal menyimpan hasil screening."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const resetCpmkForm = () => {
    setEditingCpmk(null);
    setSelectedMk("");
    setKodeCpmk("");
    setDeskripsiCpmk("");
    setCatatanCpmk("");
  };

  const handleEditCpmk = (item: Cpmk) => {
    setEditingCpmk(item.id_cpmk);
    setSelectedMk(String(item.id_mk));
    setKodeCpmk(item.kode_cpmk);
    setDeskripsiCpmk(item.deskripsi);
    setTab("cpmk");
    setSuccess("");
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmitCpmk = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (!selectedMk || !kodeCpmk.trim() || !deskripsiCpmk.trim()) {
      setError("Lengkapi mata kuliah, kode CPMK, dan deskripsi.");
      return;
    }

    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      if (editingCpmk) {
        const result = await api.put<ApiResponse<unknown>>(
          `/dosen/cpmk/${editingCpmk}`,
          {
            kode_cpmk: kodeCpmk.trim(),
            deskripsi: deskripsiCpmk.trim(),
          }
        );

        setSuccess(result.message || "CPMK berhasil diperbarui.");
      } else {
        const result = await api.post<ApiResponse<unknown>>(
          `/dosen/mata-kuliah/${selectedMk}/cpmk`,
          {
            kode_cpmk: kodeCpmk.trim(),
            deskripsi: deskripsiCpmk.trim(),
          }
        );

        setSuccess(result.message || "CPMK berhasil diajukan.");
      }

      resetCpmkForm();
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menyimpan pengajuan CPMK."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteCpmk = async (item: Cpmk) => {
    if (item.status_data !== "DRAFT") return;

    if (
      !window.confirm(
        `Yakin ingin menghapus CPMK ${item.kode_cpmk}? Tindakan ini tidak dapat dibatalkan.`
      )
    ) {
      return;
    }

    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const result = await api.delete<ApiResponse<unknown>>(
        `/dosen/cpmk/${item.id_cpmk}`
      );

      setSuccess(result.message || "CPMK berhasil dihapus.");

      if (editingCpmk === item.id_cpmk) {
        resetCpmkForm();
      }

      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menghapus CPMK."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f3f6fb] text-sm text-slate-500">
        Memuat dashboard dosen...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f3f6fb] font-sans text-[13px] text-[#1e293b]">
      <header className="sticky top-0 z-20 flex h-[64px] items-center justify-between border-b border-[#e5eaf1] bg-white px-6">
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
              {profile?.nama || "Dosen"}
            </div>
            <div className="text-[10px] text-[#64748b]">
              Dosen Pembimbing
            </div>
          </div>

          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#e6f1fe] text-xs font-bold text-[#0b5cb0]">
            {getInitials(profile?.nama)}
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
            MENU UTAMA
          </div>

          <button
            type="button"
            onClick={() => setTab("screening")}
            className={`mb-1 flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-xs font-semibold ${
              tab === "screening"
                ? "bg-[#e6f1fe] text-[#0b5cb0]"
                : "text-[#475569] hover:bg-slate-50"
            }`}
          >
            <span className="text-base">▤</span>
            Screening Magang
            {pendingCount > 0 && (
              <span className="ml-auto rounded-full bg-red-100 px-2 py-0.5 text-[10px] text-red-700">
                {pendingCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setTab("mahasiswa")}
            className={`mb-1 flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-xs font-semibold ${
              tab === "mahasiswa"
                ? "bg-[#e6f1fe] text-[#0b5cb0]"
                : "text-[#475569] hover:bg-slate-50"
            }`}
          >
            <span className="text-base">♙</span>
            Mahasiswa Bimbingan
            <span className="ml-auto rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-600">
              {mahasiswaBimbingan.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setTab("cpmk")}
            className={`mb-1 flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-xs font-semibold ${
              tab === "cpmk"
                ? "bg-[#e6f1fe] text-[#0b5cb0]"
                : "text-[#475569] hover:bg-slate-50"
            }`}
          >
            <span className="text-base">▦</span>
            Pengajuan CPMK
          </button>

          <div className="mb-3 mt-8 px-3 text-[10px] font-bold tracking-wider text-[#94a3b8]">
            AKUN
          </div>

          <div className="rounded-lg bg-[#f8fafc] p-3">
            <div className="text-xs font-bold text-[#0f172a]">
              {profile?.nama || "Dosen"}
            </div>
            <div className="mt-1 break-all text-[10px] text-[#64748b]">
              {profile?.email || "-"}
            </div>
            <div className="mt-1 text-[10px] text-[#64748b]">
              NIDN: {profile?.nidn || "-"}
            </div>
          </div>
        </aside>

        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto flex max-w-[1200px] flex-col gap-6">
            <div>
              <div className="mb-1 text-xs text-[#64748b]">
                Dashboard / Dosen
              </div>
              <h1 className="text-[22px] font-bold text-[#0f172a]">
                Dashboard Dosen
              </h1>
              <p className="mt-1 text-xs text-[#64748b]">
                Kelola screening pengajuan magang, mahasiswa bimbingan, dan CPMK.
              </p>
            </div>

            {(error || success) && (
              <div
                role="alert"
                className={`flex items-start justify-between gap-3 rounded-lg border px-4 py-3 text-xs ${
                  error
                    ? "border-red-200 bg-red-50 text-red-700"
                    : "border-green-200 bg-green-50 text-green-700"
                }`}
              >
                <span>{error || success}</span>
                <button
                  type="button"
                  onClick={() => {
                    setError("");
                    setSuccess("");
                  }}
                  className="font-bold"
                >
                  ✕
                </button>
              </div>
            )}

            <div className="grid grid-cols-3 gap-2 md:hidden">
              <button
                type="button"
                onClick={() => setTab("screening")}
                className={`rounded-lg px-2 py-3 text-[11px] font-semibold ${
                  tab === "screening"
                    ? "bg-[#0f6fd1] text-white"
                    : "border border-slate-200 bg-white text-slate-600"
                }`}
              >
                Screening
              </button>
              <button
                type="button"
                onClick={() => setTab("mahasiswa")}
                className={`rounded-lg px-2 py-3 text-[11px] font-semibold ${
                  tab === "mahasiswa"
                    ? "bg-[#0f6fd1] text-white"
                    : "border border-slate-200 bg-white text-slate-600"
                }`}
              >
                Mahasiswa
              </button>
              <button
                type="button"
                onClick={() => setTab("cpmk")}
                className={`rounded-lg px-2 py-3 text-[11px] font-semibold ${
                  tab === "cpmk"
                    ? "bg-[#0f6fd1] text-white"
                    : "border border-slate-200 bg-white text-slate-600"
                }`}
              >
                CPMK
              </button>
            </div>

            {tab === "screening" ? (
              <>
                <section>
                  <div className="mb-3 flex items-center gap-2">
                    <span className="h-4 w-1 rounded bg-[#0f6fd1]" />
                    <h2 className="font-bold text-[#0f172a]">
                      Ringkasan Pengajuan Mahasiswa
                    </h2>
                  </div>

                  <div className="grid grid-cols-2 gap-3 xl:grid-cols-5">
                    <StatCard
                      label="Total Pengajuan"
                      value={pengajuan.length}
                      color="bg-[#17708f]"
                    />
                    <StatCard
                      label="Perlu Screening"
                      value={pendingCount}
                      color="bg-[#2f6fb5]"
                    />
                    <StatCard
                      label="Perlu Perbaikan"
                      value={repairCount}
                      color="bg-[#c07825]"
                    />
                    <StatCard
                      label="Disetujui Dosen"
                      value={approvedCount}
                      color="bg-[#257d52]"
                    />
                    <StatCard
                      label="Ditolak Dosen"
                      value={rejectedCount}
                      color="bg-[#c0403c]"
                    />
                  </div>
                </section>

                <div className="grid min-w-0 grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(340px,0.9fr)_minmax(0,1.4fr)]">
                  <section className="min-w-0 rounded-xl border border-[#e5eaf1] bg-white p-4 shadow-sm sm:p-5">
                    <h2 className="mb-4 font-bold text-[#0f172a]">
                      Daftar Pengajuan Magang
                    </h2>

                    <input
                      type="search"
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Cari nama, NIM, atau program..."
                      className="mb-3 h-10 w-full rounded-lg border border-[#cbd5e1] px-3 text-xs outline-none focus:border-[#0f6fd1]"
                    />

                    <select
                      value={filterStatus}
                      onChange={(event) => setFilterStatus(event.target.value)}
                      className="mb-4 h-10 w-full rounded-lg border border-[#cbd5e1] bg-white px-3 text-xs outline-none focus:border-[#0f6fd1]"
                    >
                      <option value="SEMUA">Semua status</option>
                      <option value="MENUNGGU_SCREENING">
                        Menunggu Screening
                      </option>
                      <option value="PERLU_PERBAIKAN_DOSEN">
                        Perlu Perbaikan
                      </option>
                      <option value="DISETUJUI_DOSEN">
                        Disetujui Dosen
                      </option>
                      <option value="DITOLAK_DOSEN">
                        Ditolak Dosen
                      </option>
                    </select>

                    <div className="flex flex-col gap-2">
                      {filteredPengajuan.map((item) => {
                        const active = selectedId === item.id_pengajuan;

                        return (
                          <button
                            type="button"
                            key={item.id_pengajuan}
                            onClick={() => {
                              setSelectedId(item.id_pengajuan);
                              setCatatanScreening("");
                              setError("");
                              setSuccess("");
                            }}
                            className={`w-full rounded-lg border p-3 text-left transition ${
                              active
                                ? "border-[#0f6fd1] bg-[#eef6ff]"
                                : "border-[#e5eaf1] hover:bg-slate-50"
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="truncate text-xs font-bold text-[#0f172a]">
                                  {item.mahasiswa?.nama || "Mahasiswa"}
                                </div>
                                <div className="mt-1 text-[10px] text-[#64748b]">
                                  {item.mahasiswa?.nim || "-"}
                                </div>
                              </div>
                              <span
                                className={`shrink-0 rounded-full px-2 py-1 text-[9px] font-semibold ${statusClass(item.status)}`}
                              >
                                {screeningLabel(item.status)}
                              </span>
                            </div>

                            <div className="mt-2 text-xs text-[#334155]">
                              {item.program?.nama_program || "Program magang"}
                            </div>
                            <div className="mt-1 text-[10px] text-[#64748b]">
                              {item.program?.instansi?.nama_instansi || "-"}
                            </div>
                            <div className="mt-2 text-[10px] text-[#94a3b8]">
                              Diajukan {formatDate(item.tanggal_pengajuan)}
                            </div>
                          </button>
                        );
                      })}

                      {filteredPengajuan.length === 0 && (
                        <div className="rounded-lg bg-[#f8fafc] px-3 py-8 text-center text-xs text-[#64748b]">
                          Tidak ada pengajuan yang ditemukan.
                        </div>
                      )}
                    </div>
                  </section>

                  <section className="min-w-0 rounded-xl border border-[#e5eaf1] bg-white p-4 shadow-sm sm:p-5">
                    {!selectedPengajuan ? (
                      <div className="py-12 text-center text-xs text-[#64748b]">
                        Pilih pengajuan mahasiswa untuk melihat detail.
                      </div>
                    ) : (
                      <>
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <h2 className="font-bold text-[#0f172a]">
                              Detail Pengajuan
                            </h2>
                            <p className="mt-1 text-xs text-[#64748b]">
                              {selectedPengajuan.mahasiswa?.nama}
                            </p>
                          </div>

                          <span
                            className={`rounded-full px-3 py-1.5 text-[10px] font-semibold ${statusClass(selectedPengajuan.status)}`}
                          >
                            {screeningLabel(selectedPengajuan.status)}
                          </span>
                        </div>

                        <div className="mt-4 grid grid-cols-1 gap-3 rounded-lg bg-[#f8fafc] p-4 sm:grid-cols-2">
                          <Info
                            label="NIM"
                            value={selectedPengajuan.mahasiswa?.nim}
                          />
                          <Info
                            label="Program Studi"
                            value={selectedPengajuan.mahasiswa?.prodi}
                          />
                          <Info
                            label="Program Magang"
                            value={selectedPengajuan.program?.nama_program}
                          />
                          <Info
                            label="Instansi"
                            value={selectedPengajuan.program?.instansi?.nama_instansi}
                          />
                          <Info
                            label="Periode Mulai"
                            value={formatDate(selectedPengajuan.program?.periode_mulai)}
                          />
                          <Info
                            label="Periode Selesai"
                            value={formatDate(selectedPengajuan.program?.periode_selesai)}
                          />
                          <Info
                            label="Tanggal Pengajuan"
                            value={formatDate(selectedPengajuan.tanggal_pengajuan)}
                          />
                        </div>

                        <div className="mt-5">
                          <h3 className="font-bold text-[#0f172a]">
                            Dokumen Persyaratan
                          </h3>
                          <p className="mb-3 mt-1 text-[11px] text-[#64748b]">
                            Dokumen yang diunggah oleh mahasiswa.
                          </p>

                          <div className="flex flex-col gap-2">
                            {(selectedPengajuan.dokumen_pengajuans || []).map(
                              (doc) => {
                                const documentUrl = getDocumentUrl(doc.url_file);

                                return (
                                  <div
                                    key={doc.id_dokumen}
                                    className="flex items-center justify-between gap-3 rounded-lg border border-[#e5eaf1] p-3"
                                  >
                                    <div className="min-w-0">
                                      <div className="truncate text-xs font-semibold text-[#0f172a]">
                                        {doc.nama_dokumen}
                                      </div>
                                      <div className="mt-1 text-[10px] text-[#64748b]">
                                        {doc.jenis_dokumen || "Dokumen"}
                                      </div>
                                    </div>

                                    {documentUrl ? (
                                      <a
                                        href={documentUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="shrink-0 rounded-lg border border-[#cbd5e1] px-3 py-2 text-[10px] font-semibold text-[#0f6fd1] hover:bg-blue-50"
                                      >
                                        Buka
                                      </a>
                                    ) : (
                                      <span className="shrink-0 text-[10px] text-red-600">
                                        URL tidak tersedia
                                      </span>
                                    )}
                                  </div>
                                );
                              }
                            )}

                            {(selectedPengajuan.dokumen_pengajuans || []).length ===
                              0 && (
                              <div className="rounded-lg bg-[#f8fafc] p-4 text-xs text-[#64748b]">
                                Belum ada dokumen yang diunggah.
                              </div>
                            )}
                          </div>
                        </div>

                        {selectedPengajuan.status === "MENUNGGU_SCREENING" ? (
                          <div className="mt-5 border-t border-[#e5eaf1] pt-5">
                            <h3 className="font-bold text-[#0f172a]">
                              Keputusan Screening
                            </h3>

                            <label className="mb-2 mt-3 block text-xs text-[#475569]">
                              Catatan untuk mahasiswa
                            </label>

                            <textarea
                              rows={4}
                              value={catatanScreening}
                              onChange={(event) =>
                                setCatatanScreening(event.target.value)
                              }
                              placeholder="Tulis catatan, alasan penolakan, atau bagian yang harus diperbaiki..."
                              className="w-full resize-y rounded-lg border border-[#cbd5e1] px-3 py-2.5 text-xs outline-none focus:border-[#0f6fd1]"
                            />

                            <p className="mt-1 text-[10px] text-[#64748b]">
                              Catatan wajib diisi jika memilih Tolak Pengajuan
                              atau Minta Perbaikan.
                            </p>

                            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                              <button
                                type="button"
                                disabled={submitting}
                                onClick={() =>
                                  handleScreening(
                                    selectedPengajuan.id_pengajuan,
                                    "DISETUJUI"
                                  )
                                }
                                className="min-h-10 rounded-lg bg-[#257d52] px-3 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
                              >
                                Setujui
                              </button>

                              <button
                                type="button"
                                disabled={submitting}
                                onClick={() =>
                                  handleScreening(
                                    selectedPengajuan.id_pengajuan,
                                    "PERLU_PERBAIKAN"
                                  )
                                }
                                className="min-h-10 rounded-lg border border-orange-200 bg-orange-50 px-3 text-xs font-semibold text-orange-700 hover:bg-orange-100 disabled:opacity-50"
                              >
                                Minta Perbaikan
                              </button>

                              <button
                                type="button"
                                disabled={submitting}
                                onClick={() =>
                                  handleScreening(
                                    selectedPengajuan.id_pengajuan,
                                    "DITOLAK"
                                  )
                                }
                                className="min-h-10 rounded-lg border border-red-200 bg-white px-3 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                              >
                                Tolak Pengajuan
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="mt-5 rounded-lg border border-[#e5eaf1] bg-[#f8fafc] p-4">
                            <div className="text-xs font-bold text-[#0f172a]">
                              Hasil Screening Terakhir
                            </div>

                            {selectedPengajuan.screenings?.[0] ? (
                              <>
                                <div className="mt-2 text-xs font-semibold text-[#334155]">
                                  {selectedPengajuan.screenings[0].hasil.replaceAll(
                                    "_",
                                    " "
                                  )}
                                </div>
                                <div className="mt-1 whitespace-pre-wrap text-xs text-[#475569]">
                                  {selectedPengajuan.screenings[0].catatan ||
                                    "Tidak ada catatan screening."}
                                </div>
                                <div className="mt-2 text-[10px] text-[#94a3b8]">
                                  {formatDate(
                                    selectedPengajuan.screenings[0].tanggal_screening
                                  )}
                                </div>
                              </>
                            ) : (
                              <div className="mt-2 text-xs text-[#475569]">
                                Belum ada catatan screening.
                              </div>
                            )}
                          </div>
                        )}
                      </>
                    )}
                  </section>
                </div>
              </>
            ) : tab === "cpmk" ? (
              <>
                <section>
                  <div className="mb-3 flex items-center gap-2">
                    <span className="h-4 w-1 rounded bg-[#0f6fd1]" />
                    <h2 className="font-bold text-[#0f172a]">
                      Ringkasan Pengajuan CPMK
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <StatCard
                      label="Total CPMK"
                      value={cpmks.length}
                      color="bg-[#17708f]"
                    />
                    <StatCard
                      label="Menunggu Pemeriksaan"
                      value={draftCount}
                      color="bg-[#b7791f]"
                    />
                    <StatCard
                      label="Terverifikasi"
                      value={verifiedCount}
                      color="bg-[#257d52]"
                    />
                  </div>
                </section>

                <section className="rounded-xl border border-[#e5eaf1] bg-white p-4 shadow-sm sm:p-5">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="font-bold text-[#0f172a]">
                        {editingCpmk ? "Edit CPMK" : "Ajukan CPMK Baru"}
                      </h2>
                      <p className="mt-1 text-[11px] text-[#64748b]">
                        CPMK yang diajukan akan diperiksa oleh Admin Prodi.
                      </p>
                    </div>

                    {editingCpmk && (
                      <button
                        type="button"
                        onClick={resetCpmkForm}
                        className="rounded-lg border border-[#cbd5e1] px-3 py-2 text-[10px] font-semibold text-[#475569]"
                      >
                        Batal Edit
                      </button>
                    )}
                  </div>

                  <form onSubmit={handleSubmitCpmk} className="space-y-4">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
                        Mata Kuliah
                      </label>
                      <select
                        value={selectedMk}
                        onChange={(event) => setSelectedMk(event.target.value)}
                        disabled={!!editingCpmk}
                        className="h-11 w-full rounded-lg border border-[#cbd5e1] bg-white px-3 text-xs outline-none focus:border-[#0f6fd1] disabled:bg-slate-100"
                        required
                      >
                        <option value="">Pilih mata kuliah</option>
                        {mataKuliah.map((mk) => (
                          <option key={mk.id_mk} value={mk.id_mk}>
                            {mk.kode_mk} - {mk.nama_mk} ({mk.sks} SKS)
                          </option>
                        ))}
                      </select>

                      {mataKuliah.length === 0 && (
                        <p className="mt-1 text-[10px] text-amber-700">
                          Belum ada mata kuliah terverifikasi.
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
                        Kode CPMK
                      </label>
                      <input
                        value={kodeCpmk}
                        onChange={(event) => setKodeCpmk(event.target.value)}
                        maxLength={30}
                        placeholder="Contoh: CPMK-01"
                        className="h-11 w-full rounded-lg border border-[#cbd5e1] px-3 text-xs outline-none focus:border-[#0f6fd1]"
                        required
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
                        Deskripsi CPMK
                      </label>
                      <textarea
                        rows={4}
                        value={deskripsiCpmk}
                        onChange={(event) =>
                          setDeskripsiCpmk(event.target.value)
                        }
                        placeholder="Jelaskan kemampuan yang harus dikuasai mahasiswa..."
                        className="w-full resize-y rounded-lg border border-[#cbd5e1] px-3 py-2.5 text-xs outline-none focus:border-[#0f6fd1]"
                        required
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submitting || mataKuliah.length === 0}
                      className="min-h-11 rounded-lg bg-[#0f6fd1] px-5 text-xs font-semibold text-white hover:bg-[#0b5cb0] disabled:opacity-50"
                    >
                      {submitting
                        ? "Menyimpan..."
                        : editingCpmk
                          ? "Simpan Perubahan"
                          : "Ajukan CPMK"}
                    </button>
                  </form>
                </section>

                <section className="rounded-xl border border-[#e5eaf1] bg-white p-4 shadow-sm sm:p-5">
                  <h2 className="mb-4 font-bold text-[#0f172a]">
                    Riwayat Pengajuan CPMK Saya
                  </h2>

                  <div className="flex flex-col gap-3">
                    {cpmks.map((item) => (
                      <div
                        key={item.id_cpmk}
                        className="rounded-lg border border-[#e5eaf1] p-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-[#0f172a]">
                              {item.kode_cpmk}
                            </div>
                            <div className="mt-1 text-[11px] text-[#64748b]">
                              {item.mata_kuliah?.kode_mk
                                ? `${item.mata_kuliah.kode_mk} - ${item.mata_kuliah.nama_mk}`
                                : `Mata Kuliah #${item.id_mk}`}
                            </div>
                          </div>

                          <span
                            className={`rounded-full px-3 py-1.5 text-[10px] font-semibold ${cpmkStatusClass(item.status_data)}`}
                          >
                            {item.status_data}
                          </span>
                        </div>

                        <p className="mt-3 whitespace-pre-wrap text-xs leading-relaxed text-[#475569]">
                          {item.deskripsi}
                        </p>

                        {item.catatan_admin && (
                          <div className="mt-3 rounded-lg bg-[#f8fafc] p-3">
                            <div className="text-[10px] font-bold text-[#334155]">
                              Catatan Admin
                            </div>
                            <p className="mt-1 text-xs text-[#64748b]">
                              {item.catatan_admin}
                            </p>
                          </div>
                        )}

                        {item.status_data === "DRAFT" && (
                          <div className="mt-3 flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => handleEditCpmk(item)}
                              className="rounded-lg border border-[#cbd5e1] px-3 py-2 text-[10px] font-semibold text-[#334155] hover:bg-slate-50"
                            >
                              Edit
                            </button>

                            <button
                              type="button"
                              disabled={submitting}
                              onClick={() => handleDeleteCpmk(item)}
                              className="rounded-lg border border-red-200 px-3 py-2 text-[10px] font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                            >
                              Hapus
                            </button>
                          </div>
                        )}
                      </div>
                    ))}

                    {cpmks.length === 0 && (
                      <div className="rounded-lg bg-[#f8fafc] px-3 py-10 text-center text-xs text-[#64748b]">
                        Belum ada CPMK yang pernah diajukan.
                      </div>
                    )}
                  </div>
                </section>

                <section className="rounded-xl border border-[#e5eaf1] bg-white p-4 shadow-sm sm:p-5">
                  <h2 className="mb-4 font-bold text-[#0f172a]">
                    Mata Kuliah Tersedia
                  </h2>

                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[560px] border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#e5eaf1] text-[#64748b]">
                          <th className="px-3 py-3 font-semibold">Kode</th>
                          <th className="px-3 py-3 font-semibold">Mata Kuliah</th>
                          <th className="px-3 py-3 font-semibold">SKS</th>
                          <th className="px-3 py-3 font-semibold">Semester</th>
                          <th className="px-3 py-3 font-semibold">Prodi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {mataKuliah.map((mk) => (
                          <tr
                            key={mk.id_mk}
                            className="border-b border-[#f1f5f9] last:border-0"
                          >
                            <td className="px-3 py-3 font-semibold text-[#0f172a]">
                              {mk.kode_mk}
                            </td>
                            <td className="px-3 py-3">{mk.nama_mk}</td>
                            <td className="px-3 py-3">{mk.sks}</td>
                            <td className="px-3 py-3">{mk.semester ?? "-"}</td>
                            <td className="px-3 py-3">{mk.prodi}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {mataKuliah.length === 0 && (
                    <p className="py-6 text-center text-xs text-[#64748b]">
                      Belum ada mata kuliah yang tersedia.
                    </p>
                  )}
                </section>
              </>
            ) : (
              <>
                <section>
                  <div className="mb-3 flex items-center gap-2">
                    <span className="h-4 w-1 rounded bg-[#0f6fd1]" />
                    <h2 className="font-bold text-[#0f172a]">
                      Daftar Mahasiswa Bimbingan
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <StatCard
                      label="Total Mahasiswa Bimbingan"
                      value={mahasiswaBimbingan.length}
                      color="bg-[#17708f]"
                    />
                    <StatCard
                      label="Total Pengajuan Magang"
                      value={pengajuan.length}
                      color="bg-[#2f6fb5]"
                    />
                  </div>
                </section>

                <section className="rounded-xl border border-[#e5eaf1] bg-white p-4 shadow-sm sm:p-5">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-bold text-[#0f172a]">
                        Mahasiswa yang Dibimbing
                      </h2>
                      <p className="mt-1 text-[11px] text-[#64748b]">
                        Daftar mahasiswa yang terhubung dengan akun dosen ini.
                      </p>
                    </div>

                    <span className="rounded-full bg-blue-50 px-3 py-1.5 text-[10px] font-semibold text-blue-700">
                      {mahasiswaBimbingan.length} Mahasiswa
                    </span>
                  </div>

                  <input
                    type="search"
                    value={searchMahasiswa}
                    onChange={(event) => setSearchMahasiswa(event.target.value)}
                    placeholder="Cari nama, NIM, atau program studi..."
                    className="mb-4 h-10 w-full rounded-lg border border-[#cbd5e1] px-3 text-xs outline-none focus:border-[#0f6fd1]"
                  />

                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#e5eaf1] text-[#64748b]">
                          <th className="px-3 py-3 font-semibold">No.</th>
                          <th className="px-3 py-3 font-semibold">Mahasiswa</th>
                          <th className="px-3 py-3 font-semibold">NIM</th>
                          <th className="px-3 py-3 font-semibold">Program Studi</th>
                          <th className="px-3 py-3 font-semibold">Angkatan</th>
                          <th className="px-3 py-3 font-semibold">Email</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredMahasiswa.map((item, index) => (
                          <tr
                            key={item.id_mahasiswa}
                            className="border-b border-[#f1f5f9] last:border-0 hover:bg-slate-50"
                          >
                            <td className="px-3 py-3 text-[#64748b]">
                              {index + 1}
                            </td>
                            <td className="px-3 py-3 font-semibold text-[#0f172a]">
                              {item.nama}
                            </td>
                            <td className="px-3 py-3">{item.nim}</td>
                            <td className="px-3 py-3">{item.prodi || "-"}</td>
                            <td className="px-3 py-3">{item.angkatan || "-"}</td>
                            <td className="px-3 py-3">{item.email || "-"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {filteredMahasiswa.length === 0 && (
                    <div className="rounded-lg bg-[#f8fafc] px-3 py-10 text-center text-xs text-[#64748b]">
                      {mahasiswaBimbingan.length === 0
                        ? "Belum ada mahasiswa yang ditetapkan sebagai mahasiswa bimbingan."
                        : "Mahasiswa tidak ditemukan."}
                    </div>
                  )}
                </section>
              </>
            )}

            <footer className="pb-4 text-center text-[10px] text-[#94a3b8]">
              SIMAGANG · Sistem Informasi Layanan Magang
            </footer>
          </div>
        </main>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) {
  return (
    <div className={`rounded-xl p-4 text-white shadow-sm ${color}`}>
      <div className="text-[11px] font-medium opacity-90">{label}</div>
      <div className="mt-2 text-2xl font-bold">{value}</div>
    </div>
  );
}

function Info({
  label,
  value,
}: {
  label: string;
  value?: string | number;
}) {
  return (
    <div className="min-w-0">
      <div className="text-[10px] text-[#64748b]">{label}</div>
      <div className="mt-1 break-words text-xs font-semibold text-[#0f172a]">
        {value || "-"}
      </div>
    </div>
  );
}