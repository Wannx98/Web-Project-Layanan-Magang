
"use client";

import { useEffect, useState } from "react";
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

interface DashboardResponse {
  message: string;
  user: string;
}

interface ProfileResponse {
  message: string;
  data: MahasiswaProfile;
}

export default function MahasiswaDashboard() {
  const router = useRouter();

  const [profile, setProfile] = useState<MahasiswaProfile | null>(null);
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
        const [dashboard, profileResult] = await Promise.all([
          api.get<DashboardResponse>("/mahasiswa/dashboard"),
          api.get<ProfileResponse>("/mahasiswa/profile"),
        ]);

        setWelcome(dashboard.message);
        setProfile(profileResult.data);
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

  function handleLogout() {
    api.post("/logout")
      .catch(() => {})
      .finally(() => {
        removeAuthToken();
        router.replace("/login");
      });
  }

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-[#f3f6fb]">
        <p className="text-slate-600">Memuat dashboard...</p>
      </main>
    );
  }

  if (error || !profile) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center gap-4 bg-[#f3f6fb]">
        <p className="text-red-600">{error || "Profil mahasiswa tidak ditemukan."}</p>
        <button
          onClick={() => window.location.reload()}
          className="rounded-lg bg-blue-700 px-5 py-2 text-white"
        >
          Coba Lagi
        </button>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f3f6fb] text-slate-800">
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-8 py-4">
        <div>
          <h1 className="text-xl font-bold text-blue-800">SIMAGANG</h1>
          <p className="text-xs text-slate-500">Sistem Informasi Layanan Magang</p>
        </div>

        <button
          onClick={handleLogout}
          className="rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
        >
          Keluar
        </button>
      </header>

      <div className="flex">
        <aside className="hidden min-h-screen w-64 border-r border-slate-200 bg-white p-6 md:block">
          <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Menu Mahasiswa
          </p>

          <nav className="space-y-2">
            <a href="/mahasiswa/dashboard" className="block rounded-lg bg-blue-50 px-4 py-3 text-sm font-semibold text-blue-700">
              Dashboard
            </a>
            <a href="#pengajuan" className="block rounded-lg px-4 py-3 text-sm text-slate-600 hover:bg-slate-50">
              Pengajuan Magang
            </a>
            <a href="#rekomendasi" className="block rounded-lg px-4 py-3 text-sm text-slate-600 hover:bg-slate-50">
              Rekomendasi Mata Kuliah
            </a>
            <a href="#konversi" className="block rounded-lg px-4 py-3 text-sm text-slate-600 hover:bg-slate-50">
              Konversi SKS
            </a>
          </nav>
        </aside>

        <section className="w-full p-6 md:p-10">
          <div className="mb-8">
            <p className="text-sm text-slate-500">Dashboard Mahasiswa</p>
            <h2 className="mt-1 text-2xl font-bold">
              Halo, {profile.nama}!
            </h2>
            <p className="mt-2 text-sm text-slate-500">{welcome}</p>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <p className="text-sm text-slate-500">NIM</p>
              <h3 className="mt-2 text-lg font-bold">{profile.nim}</h3>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <p className="text-sm text-slate-500">Program Studi</p>
              <h3 className="mt-2 text-lg font-bold">{profile.prodi}</h3>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <p className="text-sm text-slate-500">Angkatan</p>
              <h3 className="mt-2 text-lg font-bold">{profile.angkatan}</h3>
            </div>
          </div>

          <div className="mt-6 rounded-xl border border-slate-200 bg-white p-6">
            <h3 className="text-lg font-bold">Informasi Mahasiswa</h3>

            <div className="mt-5 grid gap-5 md:grid-cols-2">
              <div>
                <p className="text-sm text-slate-500">Nama Lengkap</p>
                <p className="mt-1 font-medium">{profile.nama}</p>
              </div>

              <div>
                <p className="text-sm text-slate-500">Email</p>
                <p className="mt-1 font-medium">{profile.email}</p>
              </div>

              <div>
                <p className="text-sm text-slate-500">Dosen Pembimbing Akademik</p>
                <p className="mt-1 font-medium">
                  {profile.dosen_pembimbing?.nama || "Belum ditentukan"}
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-500">NIDN Dosen Pembimbing</p>
                <p className="mt-1 font-medium">
                  {profile.dosen_pembimbing?.nidn || "-"}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6 grid gap-5 md:grid-cols-3">
            <div id="pengajuan" className="rounded-xl border border-slate-200 bg-white p-6">
              <h3 className="font-bold">Pengajuan Magang</h3>
              <p className="mt-2 text-sm text-slate-500">
                Lihat dan ajukan program magang.
              </p>
              <p className="mt-4 text-sm font-medium text-blue-700">
                Segera tersedia
              </p>
            </div>

            <div id="rekomendasi" className="rounded-xl border border-slate-200 bg-white p-6">
              <h3 className="font-bold">Rekomendasi Mata Kuliah</h3>
              <p className="mt-2 text-sm text-slate-500">
                Dapatkan rekomendasi mata kuliah dan CPMK menggunakan AI.
              </p>
              <p className="mt-4 text-sm font-medium text-blue-700">
                Segera tersedia
              </p>
            </div>

            <div id="konversi" className="rounded-xl border border-slate-200 bg-white p-6">
              <h3 className="font-bold">Konversi SKS</h3>
              <p className="mt-2 text-sm text-slate-500">
                Kelola pengajuan konversi atau rekognisi SKS.
              </p>
              <p className="mt-4 text-sm font-medium text-blue-700">
                Segera tersedia
              </p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
