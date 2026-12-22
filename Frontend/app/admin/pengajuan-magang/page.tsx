
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { api, getAuthToken, removeAuthToken } from "../../../lib/api";

type ApiResponse<T> = {
  message?: string;
  total?: number;
  data: T;
};

type Jenis = "REGULER" | "MANDIRI";
type FilterJenis = "SEMUA" | Jenis;
type StatusFilter = "SEMUA" | "MENUNGGU" | "DISETUJUI" | "DITOLAK";
type RiwayatStatusFilter = "SEMUA" | "DISETUJUI" | "DITOLAK";

interface Mahasiswa {
  id_mahasiswa: number;
  nim: string;
  nama: string;
  email?: string;
  prodi?: string;
  angkatan?: number;
}

interface Dokumen {
  id_dokumen?: number;
  id_dokumen_mandiri?: number;
  nama_dokumen: string;
  jenis_dokumen?: string;
  url_file?: string;
  file_path?: string;
  path_file?: string;
}

interface Screening {
  id_screening?: number;
  id_screening_mandiri?: number;
  hasil: string;
  catatan?: string;
  tanggal_screening?: string;
  tahap?: string;
  admin?: { nama?: string };
  dosen?: { nama?: string };
  admin_prodi?: { nama?: string };
}

interface Instansi {
  nama_instansi: string;
}

interface Program {
  id_program: number;
  nama_program: string;
  periode_mulai?: string;
  periode_selesai?: string;
  instansi?: Instansi;
}

interface PengajuanReguler {
  id_pengajuan: number;
  tanggal_pengajuan: string;
  status: string;
  catatan_mahasiswa?: string;
  mahasiswa: Mahasiswa;
  program?: Program;
  dokumen_pengajuans?: Dokumen[];
  screenings?: Screening[];
}

interface PengajuanMandiri {
  id_pengajuan_mandiri: number;
  tanggal_pengajuan?: string;
  created_at?: string;
  nama_instansi: string;
  alamat_instansi: string;
  website_instansi?: string;
  email_instansi?: string;
  nama_posisi: string;
  deskripsi_pekerjaan?: string;
  periode_mulai: string;
  periode_selesai: string;
  link_rekrutmen?: string;
  catatan_mahasiswa?: string;
  status: string;
  mahasiswa: Mahasiswa;
  dokumen?: Dokumen[];
  screening?: Screening[];
}

interface PengajuanItem {
  id: number;
  jenis: Jenis;
  tanggal_pengajuan: string;
  status: string;
  mahasiswa: Mahasiswa;
  nama_program: string;
  nama_instansi: string;
  alamat_instansi?: string;
  website_instansi?: string;
  email_instansi?: string;
  deskripsi_pekerjaan?: string;
  periode_mulai?: string;
  periode_selesai?: string;
  link_rekrutmen?: string;
  catatan_mahasiswa?: string;
  dokumen: Dokumen[];
  screenings: Screening[];
}

const STATUS_LABEL: Record<string, string> = {
  MENUNGGU_SCREENING: "Menunggu Screening Dosen",
  MENUNGGU_VERIFIKASI_ADMIN: "Menunggu Verifikasi Admin",
  MENUNGGU_SCREENING_DOSEN: "Menunggu Screening Dosen",
  PERLU_REVISI_ADMIN: "Menunggu Review Admin",
  PERLU_PERBAIKAN_DOSEN: "Perlu Perbaikan Dosen",
  PERLU_REVISI_DOSEN: "Perlu Revisi Dosen",
  DISETUJUI_DOSEN: "Disetujui Dosen",
  DISETUJUI_ADMIN: "Disetujui Admin",
  DITOLAK_DOSEN: "Ditolak Dosen",
  DITOLAK_ADMIN: "Ditolak Admin",
  MENUNGGU_KONFIRMASI_INSTANSI: "Menunggu Konfirmasi Instansi",
  DITERIMA_INSTANSI: "Diterima Instansi",
  DITOLAK_INSTANSI: "Ditolak Instansi",
};

function statusLabel(status: string) {
  return STATUS_LABEL[status] || status.replaceAll("_", " ");
}

function statusClass(status: string) {
  if (status.includes("MENUNGGU")) {
    return "bg-amber-50 text-amber-700";
  }

  if (status.includes("PERLU_REVISI") || status.includes("PERBAIKAN")) {
    return "bg-orange-50 text-orange-700";
  }

  if (status.includes("DITOLAK")) {
    return "bg-red-50 text-red-700";
  }

  if (status.includes("DISETUJUI") || status === "DITERIMA_INSTANSI") {
    return "bg-green-50 text-green-700";
  }

  return "bg-blue-50 text-blue-700";
}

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

function getDocumentUrl(path?: string) {
  if (!path) return null;

  if (/^https?:\/\//i.test(path)) return path;

  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
  const backendUrl = apiUrl
    .replace(/\/api\/?$/, "")
    .replace(/\/+$/, "");

  if (!backendUrl) return null;

  return `${backendUrl}/storage/${path.replace(/^\/+/, "")}`;
}

function Info({
  label,
  value,
}: {
  label: string;
  value?: string | number | null;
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

function isWaitingAdmin(item: PengajuanItem) {
  if (item.jenis === "REGULER") {
    return item.status === "DISETUJUI_DOSEN";
  }

  return (
    item.status === "MENUNGGU_VERIFIKASI_ADMIN" ||
    item.status === "PERLU_REVISI_ADMIN"
  );
}

function getAdminDecision(item: PengajuanItem) {
  if (item.jenis === "REGULER") {
    if (item.status === "DISETUJUI_ADMIN") return "DISETUJUI";
    if (item.status === "DITOLAK_ADMIN") return "DITOLAK";
    return null;
  }

  if (item.status === "MENUNGGU_SCREENING_DOSEN") {
    return "DISETUJUI";
  }

  if (item.status === "DITOLAK_ADMIN") {
    return "DITOLAK";
  }

  const adminScreening = item.screenings.find(
    (screening) =>
      screening.tahap === "ADMIN" ||
      Boolean(screening.admin) ||
      Boolean(screening.admin_prodi)
  );

  if (adminScreening?.hasil === "DISETUJUI") return "DISETUJUI";
  if (adminScreening?.hasil === "DITOLAK") return "DITOLAK";

  return null;
}

export default function AdminPengajuanMagangPage() {
  const router = useRouter();

  const [pengajuanReguler, setPengajuanReguler] = useState<PengajuanItem[]>([]);
  const [pengajuanMandiri, setPengajuanMandiri] = useState<PengajuanItem[]>([]);

  // Filter daftar aktif
  const [filterJenis, setFilterJenis] = useState<FilterJenis>("SEMUA");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("MENUNGGU");
  const [search, setSearch] = useState("");

  // Filter riwayat dibuat terpisah
  const [filterRiwayatJenis, setFilterRiwayatJenis] =
    useState<FilterJenis>("SEMUA");
  const [statusRiwayatFilter, setStatusRiwayatFilter] =
    useState<RiwayatStatusFilter>("SEMUA");
  const [searchRiwayat, setSearchRiwayat] = useState("");

  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [catatan, setCatatan] = useState("");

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
      const [regulerRes, mandiriRes] = await Promise.all([
        api.get<ApiResponse<PengajuanReguler[]>>(
          "/admin/pengajuan-magang"
        ),
        api.get<ApiResponse<PengajuanMandiri[]>>(
          "/admin/pengajuan-magang-mandiri"
        ),
      ]);

      const reguler: PengajuanItem[] = (regulerRes.data || []).map(
        (item) => ({
          id: item.id_pengajuan,
          jenis: "REGULER",
          tanggal_pengajuan: item.tanggal_pengajuan,
          status: item.status,
          mahasiswa: item.mahasiswa,
          nama_program: item.program?.nama_program || "Program Magang",
          nama_instansi: item.program?.instansi?.nama_instansi || "-",
          periode_mulai: item.program?.periode_mulai,
          periode_selesai: item.program?.periode_selesai,
          catatan_mahasiswa: item.catatan_mahasiswa,
          dokumen: item.dokumen_pengajuans || [],
          screenings: item.screenings || [],
        })
      );

      const mandiri: PengajuanItem[] = (mandiriRes.data || []).map(
        (item) => ({
          id: item.id_pengajuan_mandiri,
          jenis: "MANDIRI",
          tanggal_pengajuan:
            item.tanggal_pengajuan || item.created_at || "",
          status: item.status,
          mahasiswa: item.mahasiswa,
          nama_program: item.nama_posisi,
          nama_instansi: item.nama_instansi,
          alamat_instansi: item.alamat_instansi,
          website_instansi: item.website_instansi,
          email_instansi: item.email_instansi,
          deskripsi_pekerjaan: item.deskripsi_pekerjaan,
          periode_mulai: item.periode_mulai,
          periode_selesai: item.periode_selesai,
          link_rekrutmen: item.link_rekrutmen,
          catatan_mahasiswa: item.catatan_mahasiswa,
          dokumen: item.dokumen || [],
          screenings: item.screening || [],
        })
      );

      setPengajuanReguler(reguler);
      setPengajuanMandiri(mandiri);

      setSelectedKey((current) => {
        const semua = [...reguler, ...mandiri];

        if (
          current &&
          semua.some(
            (item) => `${item.jenis}-${item.id}` === current
          )
        ) {
          return current;
        }

        const defaultItem =
          reguler.find(isWaitingAdmin) ||
          mandiri.find(isWaitingAdmin) ||
          reguler[0] ||
          mandiri[0];

        return defaultItem
          ? `${defaultItem.jenis}-${defaultItem.id}`
          : null;
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal mengambil data pengajuan magang."
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const semuaPengajuan = useMemo(
    () => [...pengajuanReguler, ...pengajuanMandiri],
    [pengajuanReguler, pengajuanMandiri]
  );

  const selectedPengajuan = useMemo(
    () =>
      semuaPengajuan.find(
        (item) => `${item.jenis}-${item.id}` === selectedKey
      ) || null,
    [semuaPengajuan, selectedKey]
  );

  const matchSearch = (item: PengajuanItem, keywordInput: string) => {
    const keyword = keywordInput.toLowerCase().trim();

    if (!keyword) return true;

    return `${item.mahasiswa?.nama || ""} ${
      item.mahasiswa?.nim || ""
    } ${item.nama_program} ${item.nama_instansi}`
      .toLowerCase()
      .includes(keyword);
  };

  // Daftar pengajuan aktif
  const daftarAktif = useMemo(() => {
    return semuaPengajuan
      .filter(
        (item) =>
          filterJenis === "SEMUA" || item.jenis === filterJenis
      )
      .filter((item) => matchSearch(item, search))
      .filter(isWaitingAdmin)
      .sort(
        (a, b) =>
          new Date(b.tanggal_pengajuan).getTime() -
          new Date(a.tanggal_pengajuan).getTime()
      );
  }, [semuaPengajuan, filterJenis, search]);

  const daftarAktifTampil = useMemo(() => {
    if (statusFilter === "MENUNGGU" || statusFilter === "SEMUA") {
      return daftarAktif;
    }

    return [];
  }, [daftarAktif, statusFilter]);

  // Riwayat pengajuan dengan filter mandiri
  const riwayatPengajuan = useMemo(() => {
    return semuaPengajuan
      .filter(
        (item) =>
          filterRiwayatJenis === "SEMUA" ||
          item.jenis === filterRiwayatJenis
      )
      .filter((item) => matchSearch(item, searchRiwayat))
      .filter((item) => {
        const decision = getAdminDecision(item);

        if (statusRiwayatFilter === "DISETUJUI") {
          return decision === "DISETUJUI";
        }

        if (statusRiwayatFilter === "DITOLAK") {
          return decision === "DITOLAK";
        }

        return decision !== null;
      })
      .sort(
        (a, b) =>
          new Date(b.tanggal_pengajuan).getTime() -
          new Date(a.tanggal_pengajuan).getTime()
      );
  }, [
    semuaPengajuan,
    filterRiwayatJenis,
    statusRiwayatFilter,
    searchRiwayat,
  ]);

  const pendingCount = semuaPengajuan.filter(isWaitingAdmin).length;

  const approvedCount = semuaPengajuan.filter(
    (item) => getAdminDecision(item) === "DISETUJUI"
  ).length;

  const rejectedCount = semuaPengajuan.filter(
    (item) => getAdminDecision(item) === "DITOLAK"
  ).length;

  const handleReview = async (hasil: "DISETUJUI" | "DITOLAK") => {
    if (!selectedPengajuan) return;

    if (!isWaitingAdmin(selectedPengajuan)) {
      setError("Pengajuan ini tidak sedang menunggu keputusan Admin.");
      return;
    }

    if (hasil === "DITOLAK" && !catatan.trim()) {
      setError("Catatan wajib diisi jika pengajuan ditolak.");
      return;
    }

    const label = hasil === "DISETUJUI" ? "menyetujui" : "menolak";

    if (!window.confirm(`Yakin ingin ${label} pengajuan ini?`)) {
      return;
    }

    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const endpoint =
        selectedPengajuan.jenis === "REGULER"
          ? `/admin/pengajuan-magang/${selectedPengajuan.id}/review`
          : `/admin/pengajuan-magang-mandiri/${selectedPengajuan.id}/review`;

      const result = await api.put<ApiResponse<unknown>>(endpoint, {
        hasil,
        catatan: catatan.trim() || null,
      });

      setSuccess(
        result.message || "Review pengajuan berhasil disimpan."
      );

      setCatatan("");

      await loadData();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal menyimpan review."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = () => {
    removeAuthToken();
    router.replace("/login");
  };

  const pilihPengajuan = (item: PengajuanItem) => {
    setSelectedKey(`${item.jenis}-${item.id}`);
    setCatatan("");
    setError("");
    setSuccess("");
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f3f6fb] text-sm text-slate-500">
        Memuat pengajuan magang...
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

        <button
          type="button"
          onClick={handleLogout}
          className="rounded-lg border border-[#cbd5e1] bg-white px-3 py-2 text-xs font-semibold text-[#475569] hover:bg-slate-50"
        >
          Keluar
        </button>
      </header>

      <main className="mx-auto max-w-[1440px] p-4 sm:p-6 lg:p-8">
        <div className="mx-auto flex max-w-[1250px] flex-col gap-6">
          <div>
            <div className="mb-1 text-xs text-[#64748b]">
              Dashboard / Admin / Pengajuan Magang
            </div>
            <h1 className="text-[22px] font-bold text-[#0f172a]">
              Pengajuan Magang
            </h1>
            <p className="mt-1 text-xs text-[#64748b]">
              Kelola verifikasi pengajuan magang Reguler dan Mandiri.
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

          <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <StatCard
              label="Total Pengajuan"
              value={semuaPengajuan.length}
              color="bg-[#17708f]"
            />
            <StatCard
              label="Menunggu Verifikasi"
              value={pendingCount}
              color="bg-[#2f6fb5]"
            />
            <StatCard
              label="Sudah Disetujui"
              value={approvedCount}
              color="bg-[#257d52]"
            />
            <StatCard
              label="Ditolak"
              value={rejectedCount}
              color="bg-[#c0403c]"
            />
          </section>

          <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(340px,0.9fr)_minmax(0,1.4fr)]">
            <div className="flex min-w-0 flex-col gap-5">
              {/* DAFTAR PENGAJUAN AKTIF */}
              <section className="rounded-xl border border-[#e5eaf1] bg-white p-4 shadow-sm sm:p-5">
                <h2 className="mb-4 font-bold text-[#0f172a]">
                  Daftar Pengajuan Aktif
                </h2>

                <div className="mb-3 grid grid-cols-3 gap-1 rounded-lg bg-[#f1f5f9] p-1">
                  {(["SEMUA", "REGULER", "MANDIRI"] as FilterJenis[]).map(
                    (jenis) => (
                      <button
                        key={jenis}
                        type="button"
                        onClick={() => setFilterJenis(jenis)}
                        className={`rounded-md px-2 py-2 text-[10px] font-semibold ${
                          filterJenis === jenis
                            ? "bg-white text-[#0f6fd1] shadow-sm"
                            : "text-[#64748b]"
                        }`}
                      >
                        {jenis === "SEMUA"
                          ? "Semua"
                          : jenis === "REGULER"
                            ? "Reguler"
                            : "Mandiri"}
                      </button>
                    )
                  )}
                </div>

                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Cari mahasiswa, program, atau instansi..."
                  className="mb-2 h-9 w-full rounded-lg border border-[#cbd5e1] bg-white px-3 text-xs outline-none focus:border-[#0f6fd1]"
                />

                <select
                  value={statusFilter}
                  onChange={(event) =>
                    setStatusFilter(event.target.value as StatusFilter)
                  }
                  className="mb-3 h-9 w-full rounded-lg border border-[#cbd5e1] bg-white px-3 text-xs outline-none focus:border-[#0f6fd1]"
                >
                  <option value="MENUNGGU">
                    Menunggu Verifikasi Admin
                  </option>
                  <option value="SEMUA">Semua Status</option>
                  <option value="DISETUJUI">Disetujui</option>
                  <option value="DITOLAK">Ditolak</option>
                </select>

                <div className="mb-3 text-[10px] text-[#64748b]">
                  Menampilkan {daftarAktifTampil.length} pengajuan aktif
                </div>

                <div className="flex flex-col gap-2">
                  {daftarAktifTampil.map((item) => {
                    const key = `${item.jenis}-${item.id}`;
                    const active = selectedKey === key;

                    return (
                      <button
                        type="button"
                        key={key}
                        onClick={() => pilihPengajuan(item)}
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
                            className={`shrink-0 rounded-full px-2 py-1 text-[9px] font-semibold ${statusClass(
                              item.status
                            )}`}
                          >
                            {statusLabel(item.status)}
                          </span>
                        </div>

                        <div className="mt-2 flex items-center gap-2">
                          <JenisBadge jenis={item.jenis} />
                          <span className="truncate text-xs text-[#334155]">
                            {item.nama_program}
                          </span>
                        </div>

                        <div className="mt-1 text-[10px] text-[#64748b]">
                          {item.nama_instansi}
                        </div>
                        <div className="mt-2 text-[10px] text-[#94a3b8]">
                          Diajukan {formatDate(item.tanggal_pengajuan)}
                        </div>
                      </button>
                    );
                  })}

                  {daftarAktifTampil.length === 0 && (
                    <div className="rounded-lg bg-[#f8fafc] px-3 py-8 text-center text-xs text-[#64748b]">
                      Tidak ada pengajuan aktif untuk filter ini.
                    </div>
                  )}
                </div>
              </section>

              {/* RIWAYAT PENGAJUAN */}
              <section className="rounded-xl border border-[#e5eaf1] bg-white p-4 shadow-sm sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-bold text-[#0f172a]">
                    Riwayat Pengajuan
                  </h2>
                  <span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-600">
                    {riwayatPengajuan.length} data
                  </span>
                </div>

                <p className="mb-3 mt-1 text-[10px] text-[#64748b]">
                  Pengajuan yang sudah disetujui atau ditolak Admin.
                </p>

                {/* Filter jenis riwayat */}
                <div className="mb-3 grid grid-cols-3 gap-1 rounded-lg bg-[#f1f5f9] p-1">
                  {(["SEMUA", "REGULER", "MANDIRI"] as FilterJenis[]).map(
                    (jenis) => (
                      <button
                        key={jenis}
                        type="button"
                        onClick={() => setFilterRiwayatJenis(jenis)}
                        className={`rounded-md px-2 py-2 text-[10px] font-semibold ${
                          filterRiwayatJenis === jenis
                            ? "bg-white text-[#0f6fd1] shadow-sm"
                            : "text-[#64748b]"
                        }`}
                      >
                        {jenis === "SEMUA"
                          ? "Semua"
                          : jenis === "REGULER"
                            ? "Reguler"
                            : "Mandiri"}
                      </button>
                    )
                  )}
                </div>

                {/* Pencarian khusus riwayat */}
                <input
                  type="search"
                  value={searchRiwayat}
                  onChange={(event) => setSearchRiwayat(event.target.value)}
                  placeholder="Cari mahasiswa, posisi, atau instansi..."
                  className="mb-2 h-9 w-full rounded-lg border border-[#cbd5e1] bg-white px-3 text-xs outline-none focus:border-[#0f6fd1]"
                />

                {/* Filter status riwayat */}
                <select
                  value={statusRiwayatFilter}
                  onChange={(event) =>
                    setStatusRiwayatFilter(
                      event.target.value as RiwayatStatusFilter
                    )
                  }
                  className="mb-3 h-9 w-full rounded-lg border border-[#cbd5e1] bg-white px-3 text-xs outline-none focus:border-[#0f6fd1]"
                >
                  <option value="SEMUA">Semua Status</option>
                  <option value="DISETUJUI">Disetujui</option>
                  <option value="DITOLAK">Ditolak</option>
                </select>

                <div className="mb-3 text-[10px] text-[#64748b]">
                  Menampilkan {riwayatPengajuan.length} riwayat pengajuan
                </div>

                <div className="flex flex-col gap-2">
                  {riwayatPengajuan.map((item) => {
                    const key = `${item.jenis}-${item.id}`;
                    const active = selectedKey === key;
                    const decision = getAdminDecision(item);

                    return (
                      <button
                        type="button"
                        key={key}
                        onClick={() => pilihPengajuan(item)}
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
                            className={`shrink-0 rounded-full px-2 py-1 text-[9px] font-semibold ${
                              decision === "DISETUJUI"
                                ? "bg-green-50 text-green-700"
                                : "bg-red-50 text-red-700"
                            }`}
                          >
                            {decision === "DISETUJUI"
                              ? "Disetujui Admin"
                              : "Ditolak Admin"}
                          </span>
                        </div>

                        <div className="mt-2 flex items-center gap-2">
                          <JenisBadge jenis={item.jenis} />
                          <span className="truncate text-xs text-[#334155]">
                            {item.nama_program}
                          </span>
                        </div>

                        <div className="mt-1 text-[10px] text-[#64748b]">
                          {item.nama_instansi}
                        </div>

                        <div className="mt-2 text-[10px] text-[#94a3b8]">
                          Diajukan {formatDate(item.tanggal_pengajuan)}
                        </div>
                      </button>
                    );
                  })}

                  {riwayatPengajuan.length === 0 && (
                    <div className="rounded-lg bg-[#f8fafc] p-8 text-center text-xs text-[#64748b]">
                      Belum ada riwayat pengajuan untuk filter ini.
                    </div>
                  )}
                </div>
              </section>
            </div>

            {/* DETAIL PENGAJUAN */}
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

                    <div className="flex flex-wrap gap-2">
                      <JenisBadge jenis={selectedPengajuan.jenis} />
                      <span
                        className={`rounded-full px-3 py-1.5 text-[10px] font-semibold ${statusClass(
                          selectedPengajuan.status
                        )}`}
                      >
                        {statusLabel(selectedPengajuan.status)}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-3 rounded-lg bg-[#f8fafc] p-4 sm:grid-cols-2">
                    <Info
                      label="Nama Mahasiswa"
                      value={selectedPengajuan.mahasiswa?.nama}
                    />
                    <Info
                      label="NIM"
                      value={selectedPengajuan.mahasiswa?.nim}
                    />
                    <Info
                      label="Program Studi"
                      value={selectedPengajuan.mahasiswa?.prodi}
                    />
                    <Info
                      label="Jenis Pengajuan"
                      value={selectedPengajuan.jenis}
                    />
                    <Info
                      label="Posisi / Program Magang"
                      value={selectedPengajuan.nama_program}
                    />
                    <Info
                      label="Instansi"
                      value={selectedPengajuan.nama_instansi}
                    />
                    <Info
                      label="Periode Mulai"
                      value={formatDate(selectedPengajuan.periode_mulai)}
                    />
                    <Info
                      label="Periode Selesai"
                      value={formatDate(selectedPengajuan.periode_selesai)}
                    />
                    <Info
                      label="Tanggal Pengajuan"
                      value={formatDate(selectedPengajuan.tanggal_pengajuan)}
                    />

                    {selectedPengajuan.jenis === "MANDIRI" && (
                      <>
                        <Info
                          label="Email Instansi"
                          value={selectedPengajuan.email_instansi}
                        />
                        <Info
                          label="Website Instansi"
                          value={selectedPengajuan.website_instansi}
                        />
                        <Info
                          label="Alamat Instansi"
                          value={selectedPengajuan.alamat_instansi}
                        />
                        <Info
                          label="Link Rekrutmen"
                          value={selectedPengajuan.link_rekrutmen}
                        />
                      </>
                    )}
                  </div>

                  {selectedPengajuan.deskripsi_pekerjaan && (
                    <div className="mt-4">
                      <h3 className="text-xs font-bold text-[#0f172a]">
                        Deskripsi Pekerjaan
                      </h3>
                      <p className="mt-2 whitespace-pre-wrap rounded-lg bg-[#f8fafc] p-3 text-xs leading-relaxed text-[#475569]">
                        {selectedPengajuan.deskripsi_pekerjaan}
                      </p>
                    </div>
                  )}

                  {selectedPengajuan.catatan_mahasiswa && (
                    <div className="mt-4">
                      <h3 className="text-xs font-bold text-[#0f172a]">
                        Catatan Mahasiswa
                      </h3>
                      <p className="mt-2 whitespace-pre-wrap rounded-lg bg-[#f8fafc] p-3 text-xs text-[#475569]">
                        {selectedPengajuan.catatan_mahasiswa}
                      </p>
                    </div>
                  )}

                  {/* DOKUMEN */}
                  <div className="mt-5">
                    <h3 className="font-bold text-[#0f172a]">
                      Dokumen Persyaratan
                    </h3>
                    <p className="mb-3 mt-1 text-[11px] text-[#64748b]">
                      Dokumen yang diunggah oleh mahasiswa.
                    </p>

                    <div className="flex flex-col gap-2">
                      {selectedPengajuan.dokumen.map((doc, index) => {
                        const documentUrl = getDocumentUrl(
                          doc.url_file || doc.file_path || doc.path_file
                        );

                        return (
                          <div
                            key={
                              doc.id_dokumen ||
                              doc.id_dokumen_mandiri ||
                              index
                            }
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
                      })}

                      {selectedPengajuan.dokumen.length === 0 && (
                        <div className="rounded-lg bg-[#f8fafc] p-4 text-xs text-[#64748b]">
                          Belum ada dokumen yang diunggah.
                        </div>
                      )}
                    </div>
                  </div>

                  {/* KEPUTUSAN ADMIN ATAU RIWAYAT SCREENING */}
                  {isWaitingAdmin(selectedPengajuan) ? (
                    <div className="mt-5 border-t border-[#e5eaf1] pt-5">
                      <h3 className="font-bold text-[#0f172a]">
                        Keputusan Verifikasi Admin
                      </h3>

                      <label className="mb-2 mt-3 block text-xs text-[#475569]">
                        Catatan untuk mahasiswa
                      </label>

                      <textarea
                        rows={4}
                        value={catatan}
                        onChange={(event) =>
                          setCatatan(event.target.value)
                        }
                        placeholder="Tulis catatan atau alasan keputusan..."
                        className="w-full resize-y rounded-lg border border-[#cbd5e1] px-3 py-2.5 text-xs outline-none focus:border-[#0f6fd1]"
                      />

                      <p className="mt-1 text-[10px] text-[#64748b]">
                        Catatan wajib diisi jika pengajuan ditolak.
                      </p>

                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => handleReview("DISETUJUI")}
                          className="min-h-10 rounded-lg bg-[#257d52] px-3 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
                        >
                          {submitting ? "Menyimpan..." : "Setujui"}
                        </button>

                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => handleReview("DITOLAK")}
                          className="min-h-10 rounded-lg border border-red-200 bg-white px-3 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                        >
                          {submitting ? "Menyimpan..." : "Tolak Pengajuan"}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-5 rounded-lg border border-[#e5eaf1] bg-[#f8fafc] p-4">
                      <div className="text-xs font-bold text-[#0f172a]">
                        Riwayat Screening
                      </div>

                      {selectedPengajuan.screenings.length > 0 ? (
                        <div className="mt-3 flex flex-col gap-3">
                          {selectedPengajuan.screenings.map(
                            (screening, index) => (
                              <div
                                key={
                                  screening.id_screening ||
                                  screening.id_screening_mandiri ||
                                  index
                                }
                                className="rounded-lg border border-[#e5eaf1] bg-white p-3"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="text-xs font-semibold text-[#334155]">
                                    {screening.tahap ||
                                      (screening.admin ||
                                      screening.admin_prodi
                                        ? "ADMIN"
                                        : "DOSEN")}{" "}
                                    · {screening.hasil.replaceAll("_", " ")}
                                  </span>
                                  <span className="text-[10px] text-[#94a3b8]">
                                    {formatDate(screening.tanggal_screening)}
                                  </span>
                                </div>
                                <p className="mt-2 whitespace-pre-wrap text-xs text-[#475569]">
                                  {screening.catatan ||
                                    "Tidak ada catatan screening."}
                                </p>
                              </div>
                            )
                          )}
                        </div>
                      ) : (
                        <div className="mt-2 text-xs text-[#475569]">
                          Belum ada riwayat screening.
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </section>
          </div>

          <footer className="pb-4 text-center text-[10px] text-[#94a3b8]">
            SIMAGANG · Sistem Informasi Layanan Magang
          </footer>
        </div>
      </main>
    </div>
  );
}

function JenisBadge({ jenis }: { jenis: Jenis }) {
  return (
    <span
      className={`shrink-0 rounded px-2 py-1 text-[9px] font-bold ${
        jenis === "MANDIRI"
          ? "bg-purple-50 text-purple-700"
          : "bg-blue-50 text-blue-700"
      }`}
    >
      {jenis}
    </span>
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
