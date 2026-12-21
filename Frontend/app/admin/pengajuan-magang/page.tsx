
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { api, getAuthToken, removeAuthToken } from "../../../lib/api";

type ApiResponse<T> = {
  message?: string;
  total?: number;
  data: T;
};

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

interface Dokumen {
  id_dokumen?: number;
  id_dokumen_mandiri?: number;
  nama_dokumen: string;
  jenis_dokumen?: string;
  url_file?: string;
  file_path?: string;
  path_file?: string;
  status_verifikasi?: string;
  catatan_verifikasi?: string;
}

interface Screening {
  id_screening?: number;
  id_screening_mandiri?: number;
  hasil: string;
  catatan?: string;
  tanggal_screening?: string;
  tahap?: string;
}

interface PengajuanReguler {
  id_pengajuan: number;
  tanggal_pengajuan: string;
  status: string;
  catatan_mahasiswa?: string;
  mahasiswa: Mahasiswa;
  program?: ProgramMagang;
  dokumen_pengajuans?: Dokumen[];
  screenings?: Screening[];
}

interface PengajuanMandiri {
  id_pengajuan_mandiri: number;
  created_at?: string;
  tanggal_pengajuan?: string;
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

type JenisPengajuan = "REGULER" | "MANDIRI";
type FilterJenis = "SEMUA" | JenisPengajuan;

interface PengajuanItem {
  id: number;
  jenis: JenisPengajuan;
  tanggal_pengajuan: string;
  status: string;
  catatan_mahasiswa?: string;
  mahasiswa: Mahasiswa;
  nama_program: string;
  nama_instansi: string;
  alamat_instansi?: string;
  website_instansi?: string;
  email_instansi?: string;
  nama_posisi?: string;
  deskripsi_pekerjaan?: string;
  periode_mulai?: string;
  periode_selesai?: string;
  link_rekrutmen?: string;
  dokumen: Dokumen[];
  screenings: Screening[];
}

const STATUS_LABEL: Record<string, string> = {
  MENUNGGU_SCREENING: "Menunggu Pemeriksaan Admin",
  MENUNGGU_VERIFIKASI_ADMIN: "Menunggu Verifikasi Admin",
  MENUNGGU_SCREENING_DOSEN: "Menunggu Screening Dosen",
  PERLU_REVISI_ADMIN: "Perlu Revisi Admin",
  PERLU_PERBAIKAN_DOSEN: "Perlu Perbaikan Dosen",
  PERLU_REVISI_DOSEN: "Perlu Revisi Dosen",
  DISETUJUI_DOSEN: "Disetujui Dosen",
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
  if (
    status.includes("MENUNGGU") ||
    status.includes("PERLU_REVISI") ||
    status.includes("PERBAIKAN")
  ) {
    return status.includes("PERLU") || status.includes("REVISI")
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
  return (name || "Admin")
    .split(" ")
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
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

function canReview(item: PengajuanItem) {
  if (item.jenis === "REGULER") {
    return item.status === "MENUNGGU_SCREENING";
  }

  return (
    item.status === "MENUNGGU_VERIFIKASI_ADMIN" ||
    item.status === "PERLU_REVISI_ADMIN"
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

export default function AdminPengajuanMagangPage() {
  const router = useRouter();

  const [filterJenis, setFilterJenis] = useState<FilterJenis>("SEMUA");

  const [dataReguler, setDataReguler] = useState<PengajuanItem[]>([]);
  const [dataMandiri, setDataMandiri] = useState<PengajuanItem[]>([]);

  const [searchReguler, setSearchReguler] = useState("");
  const [searchMandiri, setSearchMandiri] = useState("");

  const [filterStatusReguler, setFilterStatusReguler] = useState("SEMUA");
  const [filterStatusMandiri, setFilterStatusMandiri] = useState("SEMUA");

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
          catatan_mahasiswa: item.catatan_mahasiswa,
          mahasiswa: item.mahasiswa,
          nama_program: item.program?.nama_program || "Program Magang",
          nama_instansi: item.program?.instansi?.nama_instansi || "-",
          periode_mulai: item.program?.periode_mulai,
          periode_selesai: item.program?.periode_selesai,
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
          catatan_mahasiswa: item.catatan_mahasiswa,
          mahasiswa: item.mahasiswa,
          nama_program: item.nama_posisi,
          nama_instansi: item.nama_instansi,
          alamat_instansi: item.alamat_instansi,
          website_instansi: item.website_instansi,
          email_instansi: item.email_instansi,
          nama_posisi: item.nama_posisi,
          deskripsi_pekerjaan: item.deskripsi_pekerjaan,
          periode_mulai: item.periode_mulai,
          periode_selesai: item.periode_selesai,
          link_rekrutmen: item.link_rekrutmen,
          dokumen: item.dokumen || [],
          screenings: item.screening || [],
        })
      );

      setDataReguler(reguler);
      setDataMandiri(mandiri);

      setSelectedKey((current) => {
        const semua = [...reguler, ...mandiri];

        if (
          current &&
          semua.some((item) => `${item.jenis}-${item.id}` === current)
        ) {
          return current;
        }

        const first = semua[0];
        return first ? `${first.jenis}-${first.id}` : null;
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal mengambil data pengajuan."
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredReguler = useMemo(() => {
    const keyword = searchReguler.toLowerCase().trim();

    return dataReguler.filter((item) => {
      const nama = item.mahasiswa?.nama || "";
      const nim = item.mahasiswa?.nim || "";

      const matchSearch =
        !keyword ||
        `${nama} ${nim} ${item.nama_program} ${item.nama_instansi}`
          .toLowerCase()
          .includes(keyword);

      const matchStatus =
        filterStatusReguler === "SEMUA" ||
        item.status === filterStatusReguler;

      return matchSearch && matchStatus;
    });
  }, [dataReguler, searchReguler, filterStatusReguler]);

  const filteredMandiri = useMemo(() => {
    const keyword = searchMandiri.toLowerCase().trim();

    return dataMandiri.filter((item) => {
      const nama = item.mahasiswa?.nama || "";
      const nim = item.mahasiswa?.nim || "";

      const matchSearch =
        !keyword ||
        `${nama} ${nim} ${item.nama_program} ${item.nama_instansi}`
          .toLowerCase()
          .includes(keyword);

      const matchStatus =
        filterStatusMandiri === "SEMUA" ||
        item.status === filterStatusMandiri;

      return matchSearch && matchStatus;
    });
  }, [dataMandiri, searchMandiri, filterStatusMandiri]);

  const semuaFiltered = useMemo(() => {
    return [...filteredReguler, ...filteredMandiri].sort(
      (a, b) =>
        new Date(b.tanggal_pengajuan).getTime() -
        new Date(a.tanggal_pengajuan).getTime()
    );
  }, [filteredReguler, filteredMandiri]);

  const selectedPengajuan = useMemo(() => {
    return (
      [...dataReguler, ...dataMandiri].find(
        (item) => `${item.jenis}-${item.id}` === selectedKey
      ) || null
    );
  }, [dataReguler, dataMandiri, selectedKey]);

  const totalCount = dataReguler.length + dataMandiri.length;
  const pendingReguler = dataReguler.filter(
    (item) => canReview(item)
  ).length;
  const pendingMandiri = dataMandiri.filter(
    (item) => canReview(item)
  ).length;

  const handleLogout = () => {
    removeAuthToken();
    router.replace("/login");
  };

  const handleReview = async (
    item: PengajuanItem,
    hasil: "DISETUJUI" | "DITOLAK" | "PERLU_REVISI"
  ) => {
    if (
      (hasil === "DITOLAK" || hasil === "PERLU_REVISI") &&
      !catatan.trim()
    ) {
      setError(
        hasil === "PERLU_REVISI"
          ? "Catatan revisi wajib diisi."
          : "Alasan penolakan wajib diisi."
      );
      return;
    }

    if (
      item.jenis === "REGULER" &&
      hasil === "PERLU_REVISI"
    ) {
      setError("Pengajuan reguler hanya mendukung keputusan Setujui atau Tolak.");
      return;
    }

    const pesan = {
      DISETUJUI: "Yakin ingin menyetujui pengajuan ini?",
      DITOLAK: "Yakin ingin menolak pengajuan ini?",
      PERLU_REVISI: "Yakin ingin meminta mahasiswa merevisi pengajuan ini?",
    }[hasil];

    if (!window.confirm(pesan)) return;

    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const endpoint =
        item.jenis === "REGULER"
          ? `/admin/pengajuan-magang/${item.id}/review`
          : `/admin/pengajuan-magang-mandiri/${item.id}/review`;

      const result = await api.put<ApiResponse<unknown>>(endpoint, {
        hasil,
        catatan: catatan.trim() || null,
      });

      setSuccess(
        result.message || "Keputusan Admin berhasil disimpan."
      );

      setCatatan("");
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal menyimpan keputusan Admin."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const renderListItem = (item: PengajuanItem) => {
    const key = `${item.jenis}-${item.id}`;
    const active = selectedKey === key;

    return (
      <button
        type="button"
        key={key}
        onClick={() => {
          setSelectedKey(key);
          setCatatan("");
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
            className={`shrink-0 rounded-full px-2 py-1 text-[9px] font-semibold ${statusClass(
              item.status
            )}`}
          >
            {statusLabel(item.status)}
          </span>
        </div>

        <div className="mt-2 flex items-center gap-2">
          <span
            className={`rounded px-2 py-1 text-[9px] font-bold ${
              item.jenis === "MANDIRI"
                ? "bg-purple-50 text-purple-700"
                : "bg-blue-50 text-blue-700"
            }`}
          >
            {item.jenis}
          </span>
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
  };

  const renderDetail = () => {
    if (!selectedPengajuan) {
      return (
        <div className="py-12 text-center text-xs text-[#64748b]">
          Pilih pengajuan mahasiswa untuk melihat detail.
        </div>
      );
    }

    const item = selectedPengajuan;

    return (
      <>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-bold text-[#0f172a]">
              Detail Pengajuan
            </h2>
            <p className="mt-1 text-xs text-[#64748b]">
              {item.mahasiswa?.nama}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <span
              className={`rounded-full px-3 py-1.5 text-[10px] font-semibold ${
                item.jenis === "MANDIRI"
                  ? "bg-purple-50 text-purple-700"
                  : "bg-blue-50 text-blue-700"
              }`}
            >
              {item.jenis}
            </span>

            <span
              className={`rounded-full px-3 py-1.5 text-[10px] font-semibold ${statusClass(
                item.status
              )}`}
            >
              {statusLabel(item.status)}
            </span>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 rounded-lg bg-[#f8fafc] p-4 sm:grid-cols-2">
          <Info label="Nama Mahasiswa" value={item.mahasiswa?.nama} />
          <Info label="NIM" value={item.mahasiswa?.nim} />
          <Info label="Program Studi" value={item.mahasiswa?.prodi} />
          <Info label="Jenis Pengajuan" value={item.jenis} />
          <Info label="Program / Posisi Magang" value={item.nama_program} />
          <Info label="Instansi" value={item.nama_instansi} />
          <Info label="Periode Mulai" value={formatDate(item.periode_mulai)} />
          <Info label="Periode Selesai" value={formatDate(item.periode_selesai)} />
          <Info label="Tanggal Pengajuan" value={formatDate(item.tanggal_pengajuan)} />

          {item.jenis === "MANDIRI" && (
            <>
              <Info label="Email Instansi" value={item.email_instansi} />
              <Info label="Website Instansi" value={item.website_instansi} />
              <Info label="Alamat Instansi" value={item.alamat_instansi} />
              <Info label="Link Rekrutmen" value={item.link_rekrutmen} />
            </>
          )}
        </div>

        {item.deskripsi_pekerjaan && (
          <div className="mt-4">
            <h3 className="text-xs font-bold text-[#0f172a]">
              Deskripsi Pekerjaan
            </h3>
            <p className="mt-2 whitespace-pre-wrap rounded-lg bg-[#f8fafc] p-3 text-xs leading-relaxed text-[#475569]">
              {item.deskripsi_pekerjaan}
            </p>
          </div>
        )}

        {item.catatan_mahasiswa && (
          <div className="mt-4">
            <h3 className="text-xs font-bold text-[#0f172a]">
              Catatan Mahasiswa
            </h3>
            <p className="mt-2 whitespace-pre-wrap rounded-lg bg-[#f8fafc] p-3 text-xs text-[#475569]">
              {item.catatan_mahasiswa}
            </p>
          </div>
        )}

        <div className="mt-5">
          <h3 className="font-bold text-[#0f172a]">
            Dokumen Persyaratan
          </h3>
          <p className="mb-3 mt-1 text-[11px] text-[#64748b]">
            Dokumen yang diunggah oleh mahasiswa.
          </p>

          <div className="flex flex-col gap-2">
            {item.dokumen.map((doc, index) => {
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
                    {doc.status_verifikasi && (
                      <div className="mt-1 text-[10px] text-[#64748b]">
                        Status dokumen: {doc.status_verifikasi}
                      </div>
                    )}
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

            {item.dokumen.length === 0 && (
              <div className="rounded-lg bg-[#f8fafc] p-4 text-xs text-[#64748b]">
                Belum ada dokumen yang diunggah.
              </div>
            )}
          </div>
        </div>

        {canReview(item) ? (
          <div className="mt-5 border-t border-[#e5eaf1] pt-5">
            <h3 className="font-bold text-[#0f172a]">
              Keputusan Admin
            </h3>

            <p className="mt-1 text-[11px] text-[#64748b]">
              {item.jenis === "REGULER"
                ? "Periksa kelengkapan administrasi pengajuan reguler."
                : "Periksa kelayakan instansi dan informasi magang mandiri."}
            </p>

            <label className="mb-2 mt-3 block text-xs text-[#475569]">
              Catatan untuk mahasiswa
            </label>

            <textarea
              rows={4}
              value={catatan}
              onChange={(event) => setCatatan(event.target.value)}
              placeholder="Tulis catatan atau alasan penolakan..."
              className="w-full resize-y rounded-lg border border-[#cbd5e1] px-3 py-2.5 text-xs outline-none focus:border-[#0f6fd1]"
            />

            <p className="mt-1 text-[10px] text-[#64748b]">
              Catatan wajib diisi jika menolak atau meminta revisi.
            </p>

            <div
              className={`mt-3 grid grid-cols-1 gap-2 ${
                item.jenis === "MANDIRI"
                  ? "sm:grid-cols-3"
                  : "sm:grid-cols-2"
              }`}
            >
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleReview(item, "DISETUJUI")}
                className="min-h-10 rounded-lg bg-[#257d52] px-3 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
              >
                Setujui
              </button>

              {item.jenis === "MANDIRI" && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleReview(item, "PERLU_REVISI")}
                  className="min-h-10 rounded-lg border border-orange-200 bg-orange-50 px-3 text-xs font-semibold text-orange-700 hover:bg-orange-100 disabled:opacity-50"
                >
                  Minta Revisi
                </button>
              )}

              <button
                type="button"
                disabled={submitting}
                onClick={() => handleReview(item, "DITOLAK")}
                className="min-h-10 rounded-lg border border-red-200 bg-white px-3 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
              >
                Tolak Pengajuan
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-5 rounded-lg border border-[#e5eaf1] bg-[#f8fafc] p-4">
            <div className="text-xs font-bold text-[#0f172a]">
              Riwayat Screening
            </div>

            {item.screenings.length > 0 ? (
              <div className="mt-3 flex flex-col gap-3">
                {item.screenings.map((screening, index) => (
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
                        {screening.tahap || "ADMIN"} ·{" "}
                        {screening.hasil.replaceAll("_", " ")}
                      </span>
                      <span className="text-[10px] text-[#94a3b8]">
                        {formatDate(screening.tanggal_screening)}
                      </span>
                    </div>

                    <p className="mt-2 whitespace-pre-wrap text-xs text-[#475569]">
                      {screening.catatan || "Tidak ada catatan screening."}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-2 text-xs text-[#475569]">
                Belum ada catatan screening.
              </div>
            )}
          </div>
        )}
      </>
    );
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

        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <div className="text-xs font-bold text-[#0f172a]">
              Admin Prodi
            </div>
            <div className="text-[10px] text-[#64748b]">
              Administrator
            </div>
          </div>

          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#e6f1fe] text-xs font-bold text-[#0b5cb0]">
            {getInitials("Admin Prodi")}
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

      <main className="mx-auto max-w-[1440px] p-4 sm:p-6 lg:p-8">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-6">
          <div>
            <div className="mb-1 text-xs text-[#64748b]">
              Dashboard / Admin / Pengajuan Magang
            </div>
            <h1 className="text-[22px] font-bold text-[#0f172a]">
              Pengajuan Magang
            </h1>
            <p className="mt-1 text-xs text-[#64748b]">
              Kelola pemeriksaan administrasi pengajuan magang reguler dan mandiri.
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

          <section>
            <div className="mb-3 flex items-center gap-2">
              <span className="h-4 w-1 rounded bg-[#0f6fd1]" />
              <h2 className="font-bold text-[#0f172a]">
                Ringkasan Pengajuan
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
              <StatCard
                label="Total Pengajuan"
                value={totalCount}
                color="bg-[#17708f]"
              />
              <StatCard
                label="Pengajuan Reguler"
                value={dataReguler.length}
                color="bg-[#2f6fb5]"
              />
              <StatCard
                label="Pengajuan Mandiri"
                value={dataMandiri.length}
                color="bg-[#7650a8]"
              />
              <StatCard
                label="Menunggu Pemeriksaan"
                value={pendingReguler + pendingMandiri}
                color="bg-[#c07825]"
              />
            </div>
          </section>

          <div className="grid min-w-0 grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(340px,0.9fr)_minmax(0,1.4fr)]">
            <section className="min-w-0 rounded-xl border border-[#e5eaf1] bg-white p-4 shadow-sm sm:p-5">
              <h2 className="mb-4 font-bold text-[#0f172a]">
                Daftar Pengajuan Magang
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

              {filterJenis === "SEMUA" ? (
                <div className="flex flex-col gap-5">
                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <h3 className="text-xs font-bold text-[#0f172a]">
                        Pengajuan Reguler
                      </h3>
                      <span className="rounded-full bg-blue-50 px-2 py-1 text-[10px] font-semibold text-blue-700">
                        {filteredReguler.length}
                      </span>
                    </div>

                    <input
                      type="search"
                      value={searchReguler}
                      onChange={(event) =>
                        setSearchReguler(event.target.value)
                      }
                      placeholder="Cari mahasiswa / program reguler..."
                      className="mb-2 h-10 w-full rounded-lg border border-[#cbd5e1] px-3 text-xs outline-none focus:border-[#0f6fd1]"
                    />

                    <select
                      value={filterStatusReguler}
                      onChange={(event) =>
                        setFilterStatusReguler(event.target.value)
                      }
                      className="mb-3 h-10 w-full rounded-lg border border-[#cbd5e1] bg-white px-3 text-xs outline-none focus:border-[#0f6fd1]"
                    >
                      <option value="SEMUA">Semua Status Reguler</option>
                      <option value="MENUNGGU_SCREENING">
                        Menunggu Pemeriksaan Admin
                      </option>
                      <option value="DITOLAK_ADMIN">Ditolak Admin</option>
                    </select>

                    <div className="flex flex-col gap-2">
                      {filteredReguler.map(renderListItem)}
                      {filteredReguler.length === 0 && (
                        <div className="rounded-lg bg-[#f8fafc] px-3 py-6 text-center text-xs text-[#64748b]">
                          Tidak ada pengajuan reguler.
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="border-t border-[#e5eaf1] pt-4">
                    <div className="mb-2 flex items-center justify-between">
                      <h3 className="text-xs font-bold text-[#0f172a]">
                        Pengajuan Mandiri
                      </h3>
                      <span className="rounded-full bg-purple-50 px-2 py-1 text-[10px] font-semibold text-purple-700">
                        {filteredMandiri.length}
                      </span>
                    </div>

                    <input
                      type="search"
                      value={searchMandiri}
                      onChange={(event) =>
                        setSearchMandiri(event.target.value)
                      }
                      placeholder="Cari mahasiswa / instansi mandiri..."
                      className="mb-2 h-10 w-full rounded-lg border border-[#cbd5e1] px-3 text-xs outline-none focus:border-[#0f6fd1]"
                    />

                    <select
                      value={filterStatusMandiri}
                      onChange={(event) =>
                        setFilterStatusMandiri(event.target.value)
                      }
                      className="mb-3 h-10 w-full rounded-lg border border-[#cbd5e1] bg-white px-3 text-xs outline-none focus:border-[#0f6fd1]"
                    >
                      <option value="SEMUA">Semua Status Mandiri</option>
                      <option value="MENUNGGU_VERIFIKASI_ADMIN">
                        Menunggu Verifikasi Admin
                      </option>
                      <option value="PERLU_REVISI_ADMIN">
                        Perlu Revisi Admin
                      </option>
                      <option value="DITOLAK_ADMIN">Ditolak Admin</option>
                      <option value="MENUNGGU_SCREENING_DOSEN">
                        Menunggu Screening Dosen
                      </option>
                    </select>

                    <div className="flex flex-col gap-2">
                      {filteredMandiri.map(renderListItem)}
                      {filteredMandiri.length === 0 && (
                        <div className="rounded-lg bg-[#f8fafc] px-3 py-6 text-center text-xs text-[#64748b]">
                          Tidak ada pengajuan mandiri.
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ) : filterJenis === "REGULER" ? (
                <>
                  <input
                    type="search"
                    value={searchReguler}
                    onChange={(event) =>
                      setSearchReguler(event.target.value)
                    }
                    placeholder="Cari nama, NIM, program, atau instansi..."
                    className="mb-3 h-10 w-full rounded-lg border border-[#cbd5e1] px-3 text-xs outline-none focus:border-[#0f6fd1]"
                  />

                  <select
                    value={filterStatusReguler}
                    onChange={(event) =>
                      setFilterStatusReguler(event.target.value)
                    }
                    className="mb-4 h-10 w-full rounded-lg border border-[#cbd5e1] bg-white px-3 text-xs outline-none focus:border-[#0f6fd1]"
                  >
                    <option value="SEMUA">Semua Status Reguler</option>
                    <option value="MENUNGGU_SCREENING">
                      Menunggu Pemeriksaan Admin
                    </option>
                    <option value="DITOLAK_ADMIN">Ditolak Admin</option>
                  </select>

                  <div className="flex flex-col gap-2">
                    {filteredReguler.map(renderListItem)}
                    {filteredReguler.length === 0 && (
                      <div className="rounded-lg bg-[#f8fafc] px-3 py-8 text-center text-xs text-[#64748b]">
                        Tidak ada pengajuan reguler.
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <input
                    type="search"
                    value={searchMandiri}
                    onChange={(event) =>
                      setSearchMandiri(event.target.value)
                    }
                    placeholder="Cari nama, NIM, posisi, atau instansi..."
                    className="mb-3 h-10 w-full rounded-lg border border-[#cbd5e1] px-3 text-xs outline-none focus:border-[#0f6fd1]"
                  />

                  <select
                    value={filterStatusMandiri}
                    onChange={(event) =>
                      setFilterStatusMandiri(event.target.value)
                    }
                    className="mb-4 h-10 w-full rounded-lg border border-[#cbd5e1] bg-white px-3 text-xs outline-none focus:border-[#0f6fd1]"
                  >
                    <option value="SEMUA">Semua Status Mandiri</option>
                    <option value="MENUNGGU_VERIFIKASI_ADMIN">
                      Menunggu Verifikasi Admin
                    </option>
                    <option value="PERLU_REVISI_ADMIN">
                      Perlu Revisi Admin
                    </option>
                    <option value="DITOLAK_ADMIN">Ditolak Admin</option>
                    <option value="MENUNGGU_SCREENING_DOSEN">
                      Menunggu Screening Dosen
                    </option>
                  </select>

                  <div className="flex flex-col gap-2">
                    {filteredMandiri.map(renderListItem)}
                    {filteredMandiri.length === 0 && (
                      <div className="rounded-lg bg-[#f8fafc] px-3 py-8 text-center text-xs text-[#64748b]">
                        Tidak ada pengajuan mandiri.
                      </div>
                    )}
                  </div>
                </>
              )}
            </section>

            <section className="min-w-0 rounded-xl border border-[#e5eaf1] bg-white p-4 shadow-sm sm:p-5">
              {renderDetail()}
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
