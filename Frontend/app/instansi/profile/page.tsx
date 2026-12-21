
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  api,
  getAuthToken,
  removeAuthToken,
} from "../../../lib/api";

type InstansiProfile = {
  id_instansi: number;
  user_id: number;
  nama_instansi: string;
  alamat: string;
  website: string | null;
  kontak_email: string;
  user?: {
    id: number;
    name: string;
    email: string;
  };
};

type ProfileResponse = {
  message: string;
  data: InstansiProfile;
};

type ProfileForm = {
  nama_instansi: string;
  alamat: string;
  website: string;
  kontak_email: string;
};

export default function InstansiProfilePage() {
  const router = useRouter();

  const [profile, setProfile] = useState<InstansiProfile | null>(null);
  const [form, setForm] = useState<ProfileForm>({
    nama_instansi: "",
    alamat: "",
    website: "",
    kontak_email: "",
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadProfile = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get<ProfileResponse>(
        "/instansi/profile"
      );

      setProfile(response.data);

      setForm({
        nama_instansi: response.data.nama_instansi ?? "",
        alamat: response.data.alamat ?? "",
        website: response.data.website ?? "",
        kontak_email: response.data.kontak_email ?? "",
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Gagal mengambil profil Instansi.";

      setError(message);

      if (
        message.toLowerCase().includes("unauthenticated") ||
        message.toLowerCase().includes("unauthorized") ||
        message.includes("401")
      ) {
        removeAuthToken();
        router.replace("/login");
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    if (!getAuthToken()) {
      router.replace("/login");
      return;
    }

    loadProfile();
  }, [loadProfile, router]);

  function handleChange(
    field: keyof ProfileForm,
    value: string
  ) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function cancelEdit() {
    if (profile) {
      setForm({
        nama_instansi: profile.nama_instansi ?? "",
        alamat: profile.alamat ?? "",
        website: profile.website ?? "",
        kontak_email: profile.kontak_email ?? "",
      });
    }

    setEditing(false);
    setError("");
  }

  async function handleSave() {
    if (
      !form.nama_instansi.trim() ||
      !form.alamat.trim() ||
      !form.kontak_email.trim()
    ) {
      setError("Nama instansi, alamat, dan email kontak wajib diisi.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const response = await api.put<ProfileResponse>(
        "/instansi/profile",
        {
          nama_instansi: form.nama_instansi.trim(),
          alamat: form.alamat.trim(),
          website: form.website.trim() || null,
          kontak_email: form.kontak_email.trim(),
        }
      );

      setProfile(response.data);

      setForm({
        nama_instansi: response.data.nama_instansi ?? "",
        alamat: response.data.alamat ?? "",
        website: response.data.website ?? "",
        kontak_email: response.data.kontak_email ?? "",
      });

      setEditing(false);
      setSuccess(
        response.message || "Profil berhasil diperbarui."
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal memperbarui profil."
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f3f6fb]">
        <p className="text-sm text-slate-500">
          Memuat profil Instansi...
        </p>
      </main>
    );
  }

  if (!profile) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#f3f6fb] p-5">
        <p className="text-sm text-red-600">
          {error || "Profil Instansi tidak ditemukan."}
        </p>

        <button
          onClick={loadProfile}
          className="rounded-lg bg-[#0f6fd1] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0b5cb0]"
        >
          Coba Lagi
        </button>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-[#f3f6fb] font-sans text-[#1e293b]">
      <main className="min-w-0 p-4 md:p-7">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-6">

          {/* PAGE TITLE */}
          <section>
            <p className="text-[11px] text-slate-500">
              Instansi / Akun
            </p>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-xl font-bold text-[#0f172a] md:text-2xl">
                  Profil Instansi
                </h1>

                <p className="mt-2 max-w-2xl text-xs leading-6 text-[#5b6b7e]">
                  Kelola informasi dan identitas instansi yang
                  terdaftar pada sistem layanan magang.
                </p>
              </div>

              {!editing && (
                <button
                  onClick={() => {
                    setEditing(true);
                    setError("");
                    setSuccess("");
                  }}
                  className="rounded-lg bg-[#0f6fd1] px-4 py-3 text-xs font-semibold text-white shadow-sm transition hover:bg-[#0b5cb0]"
                >
                  ✎ Edit Profil
                </button>
              )}
            </div>
          </section>

          {/* ALERT */}
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
              {error}
            </div>
          )}

          {success && (
            <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-xs text-green-700">
              {success}
            </div>
          )}

          {/* PROFILE SUMMARY */}
          <section className="overflow-hidden rounded-[10px] border border-[#e5eaf1] bg-white shadow-sm">

            <div className="border-b border-[#e5eaf1] bg-gradient-to-r from-[#0b5cb0] to-[#0f6fd1] px-5 py-6 md:px-7">
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-xl border border-white/30 bg-white/15 text-3xl text-white">
                  <span>▣</span>
                </div>

                <div className="min-w-0 text-white">
                  <p className="text-[10px] font-semibold tracking-[0.15em] text-blue-100">
                    PROFIL MITRA MAGANG
                  </p>

                  <h2 className="mt-1 break-words text-xl font-bold">
                    {profile.nama_instansi}
                  </h2>

                  <p className="mt-1 text-xs text-blue-100">
                    ID Instansi: {profile.id_instansi}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 md:p-7">
              <SummaryItem
                label="Nama Instansi"
                value={profile.nama_instansi}
              />

              <SummaryItem
                label="Email Kontak"
                value={profile.kontak_email}
              />

              <SummaryItem
                label="Website"
                value={profile.website || "Belum ditambahkan"}
              />

              <SummaryItem
                label="Email Akun Login"
                value={profile.user?.email || "-"}
              />
            </div>
          </section>

          {/* DETAIL PROFILE */}
          <section className="rounded-[10px] border border-[#e5eaf1] bg-white p-5 shadow-sm md:p-7">

            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e5eaf1] pb-4">
              <div>
                <h2 className="text-sm font-bold text-[#0f172a]">
                  Informasi Instansi
                </h2>

                <p className="mt-1 text-[11px] text-slate-500">
                  Informasi resmi instansi yang digunakan dalam layanan magang.
                </p>
              </div>

              {editing && (
                <span className="rounded-full bg-blue-50 px-3 py-1 text-[10px] font-semibold text-[#0b5cb0]">
                  Mode Edit
                </span>
              )}
            </div>

            <div className="mt-5 space-y-5">

              {/* NAMA */}
              <FormField label="Nama Instansi" required>
                <input
                  type="text"
                  value={form.nama_instansi}
                  disabled={!editing}
                  onChange={(e) =>
                    handleChange("nama_instansi", e.target.value)
                  }
                  placeholder="Masukkan nama instansi"
                  className={inputClass(editing)}
                />
              </FormField>

              {/* EMAIL */}
              <FormField label="Email Kontak" required>
                <input
                  type="email"
                  value={form.kontak_email}
                  disabled={!editing}
                  onChange={(e) =>
                    handleChange("kontak_email", e.target.value)
                  }
                  placeholder="contoh@instansi.com"
                  className={inputClass(editing)}
                />
              </FormField>

              {/* WEBSITE */}
              <FormField label="Website">
                <input
                  type="url"
                  value={form.website}
                  disabled={!editing}
                  onChange={(e) =>
                    handleChange("website", e.target.value)
                  }
                  placeholder="https://www.instansi.com"
                  className={inputClass(editing)}
                />
              </FormField>

              {/* ALAMAT */}
              <FormField label="Alamat Instansi" required>
                <textarea
                  value={form.alamat}
                  disabled={!editing}
                  onChange={(e) =>
                    handleChange("alamat", e.target.value)
                  }
                  rows={4}
                  placeholder="Masukkan alamat lengkap instansi"
                  className={`${inputClass(editing)} resize-y`}
                />
              </FormField>

            </div>

            {editing && (
              <div className="mt-6 flex flex-wrap justify-end gap-3 border-t border-[#e5eaf1] pt-5">

                <button
                  onClick={cancelEdit}
                  disabled={saving}
                  className="rounded-lg border border-[#dbe2ea] bg-white px-5 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Batal
                </button>

                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="rounded-lg bg-[#0f6fd1] px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#0b5cb0] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? "Menyimpan..." : "Simpan Perubahan"}
                </button>

              </div>
            )}

          </section>

          {/* ACCOUNT INFORMATION */}
          <section className="rounded-[10px] border border-[#e5eaf1] bg-white p-5 shadow-sm md:p-7">

            <h2 className="text-sm font-bold text-[#0f172a]">
              Informasi Akun
            </h2>

            <p className="mt-1 text-[11px] text-slate-500">
              Informasi akun yang digunakan untuk masuk ke SIMAGANG.
            </p>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">

              <SummaryItem
                label="Nama Akun"
                value={profile.user?.name || profile.nama_instansi}
              />

              <SummaryItem
                label="Email Login"
                value={profile.user?.email || "-"}
              />

              <SummaryItem
                label="ID Pengguna"
                value={profile.user_id}
              />

              <SummaryItem
                label="ID Instansi"
                value={profile.id_instansi}
              />

            </div>

            <div className="mt-5 rounded-lg border border-blue-100 bg-blue-50 p-4">
              <p className="text-xs font-semibold text-[#0b5cb0]">
                Informasi keamanan
              </p>

              <p className="mt-1 text-[11px] leading-5 text-slate-600">
                Email akun login ditampilkan sebagai informasi.
                Perubahan pada halaman ini hanya memperbarui data
                profil instansi, bukan kredensial login.
              </p>
            </div>

          </section>

        </div>
      </main>
    </div>
  );
}


// ========================================
// KOMPONEN PENDUKUNG
// ========================================

function SummaryItem({
  label,
  value,
}: {
  label: string;
  value: string | number;
}) {
  return (
    <div className="rounded-lg border border-[#e5eaf1] bg-[#f8fafc] p-4">
      <p className="text-[10px] font-medium text-slate-500">
        {label}
      </p>

      <p className="mt-2 break-words text-xs font-semibold text-[#1e293b]">
        {value}
      </p>
    </div>
  );
}

function FormField({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="mb-2 block text-xs font-semibold text-slate-700">
        {label}
        {required && (
          <span className="ml-1 text-red-500">*</span>
        )}
      </label>

      {children}
    </div>
  );
}

function inputClass(editing: boolean) {
  return [
    "w-full rounded-lg border px-3 py-3 text-xs outline-none transition",
    editing
      ? "border-[#dbe2ea] bg-white text-slate-700 focus:border-[#0f6fd1] focus:ring-2 focus:ring-blue-50"
      : "border-[#e5eaf1] bg-[#f8fafc] text-slate-600",
    "disabled:cursor-default",
  ].join(" ");
}
