"use client";

import { useState } from "react";

type MainTab = "akun" | "cpmk" | "ver" | "prog" | "riw";
type RoleTab = "mhs" | "dsn";
type StatusVerifikasi =
  | "Menunggu Verifikasi"
  | "Lolos Administrasi"
  | "Perlu Perbaikan"
  | "Ditolak";
type StatusCPMK =
  | "Menunggu Verifikasi"
  | "Disetujui"
  | "Perlu Perbaikan";

interface AkunMahasiswa {
  id: number;
  nama: string;
  nomor: string;
  email: string;
  prodi: string;
  dpa: string;
  aktif: boolean;
}

interface AkunDosen {
  id: number;
  nama: string;
  nomor: string;
  email: string;
  prodi: string;
  aktif: boolean;
}

interface ProgramMagang {
  id: number;
  nama: string;
  instansi: string;
  periode: string;
  syarat: string;
  link: string;
  aktif: boolean;
}

interface VerifikasiItem {
  id: number;
  nama: string;
  nim: string;
  program: string;
  org: string;
  tgl: string;
  dpa: string;
  status: StatusVerifikasi;
  note: string;
  reviewed?: boolean[];
}

interface CPMKMatkulItem {
  kode: string;
  namaMk: string;
  sks: number;
  cpmk: string;
}

interface VerifikasiCPMK {
  id: number;
  nama: string;
  nim: string;
  program: string;
  org: string;
  tgl: string;
  dpa: string;
  status: StatusCPMK;
  note: string;
  items: CPMKMatkulItem[];
}

interface RiwayatItem {
  id: number;
  nama: string;
  nim: string;
  program: string;
  org: string;
  periode: string;
  status: "Berlangsung" | "Selesai";
  konversi: string;
  mk: string;
}

interface FeedbackMsg {
  kind: "ok" | "err";
  text: string;
}

interface FormState {
  id: number | null;
  role: RoleTab;
  nama: string;
  nomor: string;
  email: string;
  prodi: string;
  dpa: string;
}

interface ProgFormState {
  id: number | null;
  nama: string;
  instansi: string;
  periode: string;
  syarat: string;
  link: string;
}

const D1 = "Dr. Rahmat Hidayat, M.Kom.";
const D2 = "Ir. Lestari Wulandari, M.T.";
const D3 = "Dr. Hendra Gunawan, M.Sc.";
const D4 = "Ratna Kusumawati, M.Kom.";
const TI = "Teknik Informatika";
const PEND: StatusVerifikasi = "Menunggu Verifikasi";

const BASE_MHS: AkunMahasiswa[] = [
  { id: 1, nama: "Aulia Rahma Putri", nomor: "1251420101", email: "aulia.rahma@student.contoh.ac.id", prodi: TI, dpa: D1, aktif: true },
  { id: 2, nama: "Rizky Maulana Akbar", nomor: "1251420114", email: "rizky.maulana@student.contoh.ac.id", prodi: TI, dpa: D1, aktif: true },
  { id: 3, nama: "Nadia Salsabila", nomor: "1251420127", email: "nadia.salsabila@student.contoh.ac.id", prodi: TI, dpa: D2, aktif: true },
  { id: 4, nama: "Fikri Ramadhan", nomor: "1251420133", email: "fikri.ramadhan@student.contoh.ac.id", prodi: TI, dpa: D2, aktif: true },
  { id: 5, nama: "Dinda Anggraeni", nomor: "1251420148", email: "dinda.anggraeni@student.contoh.ac.id", prodi: "Sistem Informasi", dpa: D3, aktif: true },
  { id: 6, nama: "Bayu Prasetyo", nomor: "1251420152", email: "bayu.prasetyo@student.contoh.ac.id", prodi: TI, dpa: D3, aktif: true },
  { id: 7, nama: "Salma Khairunnisa", nomor: "1251420166", email: "salma.khairunnisa@student.contoh.ac.id", prodi: TI, dpa: D4, aktif: true },
  { id: 8, nama: "Galih Permana", nomor: "1251420179", email: "galih.permana@student.contoh.ac.id", prodi: TI, dpa: D4, aktif: false },
];

const BASE_DSN: AkunDosen[] = [
  { id: 1, nama: D1, nomor: "0412058801", email: "rahmat.hidayat@dosen.contoh.ac.id", prodi: TI, aktif: true },
  { id: 2, nama: D2, nomor: "0420037502", email: "lestari.wulandari@dosen.contoh.ac.id", prodi: TI, aktif: true },
  { id: 3, nama: D3, nomor: "0408068003", email: "hendra.gunawan@dosen.contoh.ac.id", prodi: "Sistem Informasi", aktif: true },
  { id: 4, nama: D4, nomor: "0415099004", email: "ratna.kusumawati@dosen.contoh.ac.id", prodi: TI, aktif: true },
  { id: 5, nama: "Agus Santoso, M.T.", nomor: "0425117205", email: "agus.santoso@dosen.contoh.ac.id", prodi: TI, aktif: false },
];

const BASE_PROGRAMS: ProgramMagang[] = [
  { id: 1, nama: "Web Developer Intern", instansi: "PT Nusa Data Teknologi", periode: "1 Feb – 31 Jul 2027", syarat: "Semester ≥ 5, IPK ≥ 3,00, JavaScript", link: "nusadata.example/karier/web-intern", aktif: true },
  { id: 2, nama: "Data Analyst Intern", instansi: "Bank Digital Arunika", periode: "1 Feb – 30 Jun 2027", syarat: "Semester ≥ 6, IPK ≥ 3,25, SQL dan Python", link: "arunika.example/magang/data", aktif: true },
  { id: 3, nama: "UI/UX Designer Intern", instansi: "Studio Kreasi Antarmuka", periode: "1 Mar – 31 Agu 2027", syarat: "Semester ≥ 5, portofolio Figma", link: "kreasi.example/join/uiux", aktif: true },
  { id: 4, nama: "Network Security Intern", instansi: "PT Garuda Siber Mandiri", periode: "1 Feb – 31 Jul 2027", syarat: "Semester ≥ 6, dasar jaringan komputer", link: "garudasiber.example/internship", aktif: true },
  { id: 5, nama: "Mobile App Developer", instansi: "Diskominfo Kota Contoh", periode: "1 Feb – 31 Jul 2027", syarat: "Semester ≥ 5, Flutter atau Kotlin", link: "diskominfo.contoh.example/magang", aktif: true },
  { id: 6, nama: "QA Engineer Intern", instansi: "PT Arsa Piranti Lunak", periode: "1 Mar – 31 Agu 2027", syarat: "Semester ≥ 5, dasar pengujian perangkat lunak", link: "arsa.example/karier/qa", aktif: false },
];

const BASE_VER: VerifikasiItem[] = [
  { id: 1, nama: "Salma Khairunnisa", nim: "1251420166", program: "Web Developer Intern", org: "PT Nusa Data Teknologi", tgl: "5 Nov 2026", dpa: `Disetujui oleh ${D4}`, status: PEND, note: "" },
  { id: 2, nama: "Tegar Wijaya", nim: "1251420188", program: "Data Analyst Intern", org: "Bank Digital Arunika", tgl: "6 Nov 2026", dpa: `Disetujui oleh ${D2}`, status: PEND, note: "" },
  { id: 3, nama: "Citra Maharani", nim: "1251420191", program: "UI/UX Designer Intern", org: "Studio Kreasi Antarmuka", tgl: "9 Nov 2026", dpa: `Disetujui oleh ${D3}`, status: PEND, note: "" },
  { id: 4, nama: "Yoga Pratama", nim: "1251420205", program: "Mobile App Developer", org: "Diskominfo Kota Contoh", tgl: "28 Okt 2026", dpa: `Disetujui oleh ${D4}`, status: "Lolos Administrasi", note: "Seluruh dokumen lengkap dan sesuai." },
  { id: 5, nama: "Putri Ayu Lestari", nim: "1251420212", program: "QA Engineer Intern", org: "PT Arsa Piranti Lunak", tgl: "30 Okt 2026", dpa: `Disetujui oleh ${D1}`, status: "Perlu Perbaikan", note: "Letter of Acceptance belum ditandatangani pihak instansi. Mohon unggah ulang.", reviewed: [false, true, true, true] },
];

const BASE_CPMK: VerifikasiCPMK[] = [
  {
    id: 1,
    nama: "Maya Anggraini",
    nim: "1251420090",
    program: "UI/UX Designer Intern",
    org: "Studio Kreasi Antarmuka",
    tgl: "10 Nov 2026",
    dpa: D2,
    status: "Menunggu Verifikasi",
    note: "",
    items: [
      { kode: "TI-301", namaMk: "Interaksi Manusia dan Komputer", sks: 3, cpmk: "CPMK-2: Mampu merancang prototipe antarmuka berbasis riset pengguna." },
      { kode: "TI-305", namaMk: "Rekayasa Perangkat Lunak", sks: 3, cpmk: "CPMK-4: Mampu menerapkan metode iteratif dan pengujian usability." },
    ],
  },
  {
    id: 2,
    nama: "Hasan Basri",
    nim: "1251420103",
    program: "Web Developer Intern",
    org: "PT Nusa Data Teknologi",
    tgl: "12 Nov 2026",
    dpa: D1,
    status: "Menunggu Verifikasi",
    note: "",
    items: [
      { kode: "TI-402", namaMk: "Pemrograman Web Lanjut", sks: 3, cpmk: "CPMK-1: Mampu membangun REST API dan antarmuka modern." },
      { kode: "TI-308", namaMk: "Basis Data Lanjut", sks: 3, cpmk: "CPMK-3: Mampu merancang skema relasional dan optimasi query." },
      { kode: "TI-410", namaMk: "Manajemen Proyek TI", sks: 3, cpmk: "CPMK-2: Mampu mengelola sprint dan kolaborasi tim Agile." },
    ],
  },
  {
    id: 3,
    nama: "Rani Oktaviani",
    nim: "1251420077",
    program: "Web Developer Intern",
    org: "PT Nusa Data Teknologi",
    tgl: "18 Okt 2026",
    dpa: D4,
    status: "Disetujui",
    note: "Seluruh pemetaan CPMK dan mata kuliah telah sesuai kurikulum.",
    items: [
      { kode: "TI-402", namaMk: "Pemrograman Web", sks: 3, cpmk: "CPMK-1: Implementasi aplikasi web full-stack." },
      { kode: "TI-308", namaMk: "Basis Data Lanjut", sks: 3, cpmk: "CPMK-3: Perancangan dan migrasi basis data." },
    ],
  },
];

const BASE_RIW: RiwayatItem[] = [
  { id: 1, nama: "Yoga Pratama", nim: "1251420205", program: "Mobile App Developer", org: "Diskominfo Kota Contoh", periode: "1 Agu 2026 – 31 Jan 2027", status: "Berlangsung", konversi: "Belum diajukan", mk: "Belum ada data konversi." },
  { id: 2, nama: "Rani Oktaviani", nim: "1251420077", program: "Web Developer Intern", org: "PT Nusa Data Teknologi", periode: "1 Feb – 31 Jul 2026", status: "Selesai", konversi: "12 SKS disetujui", mk: "Pemrograman Web (3 SKS), Basis Data Lanjut (3 SKS), Rekayasa Perangkat Lunak (3 SKS), Interaksi Manusia dan Komputer (3 SKS)." },
  { id: 3, nama: "Doni Saputra", nim: "1251420081", program: "Data Analyst Intern", org: "Bank Digital Arunika", periode: "1 Feb – 30 Jun 2026", status: "Selesai", konversi: "9 SKS disetujui", mk: "Data Mining (3 SKS), Basis Data Lanjut (3 SKS), Statistika dan Probabilitas (3 SKS)." },
  { id: 4, nama: "Maya Anggraini", nim: "1251420090", program: "UI/UX Designer Intern", org: "Studio Kreasi Antarmuka", periode: "1 Mar – 31 Agu 2026", status: "Selesai", konversi: "Menunggu verifikasi", mk: "Pengajuan konversi sudah dikirim dan menunggu verifikasi." },
  { id: 5, nama: "Eko Prasetyo", nim: "1251420094", program: "Network Security Intern", org: "PT Garuda Siber Mandiri", periode: "1 Agu 2026 – 31 Jan 2027", status: "Berlangsung", konversi: "Belum diajukan", mk: "Belum ada data konversi." },
  { id: 6, nama: "Lina Marlina", nim: "1251420099", program: "QA Engineer Intern", org: "PT Arsa Piranti Lunak", periode: "1 Mar – 31 Agu 2026", status: "Selesai", konversi: "6 SKS disetujui", mk: "Pengujian Perangkat Lunak (3 SKS), Manajemen Proyek TI (3 SKS)." },
  { id: 7, nama: "Hasan Basri", nim: "1251420103", program: "Web Developer Intern", org: "PT Nusa Data Teknologi", periode: "1 Agu 2026 – 31 Jan 2027", status: "Berlangsung", konversi: "Diajukan, menunggu verifikasi", mk: "Pengajuan konversi sudah dikirim dan menunggu verifikasi." },
];

const BADGE_VER: Record<StatusVerifikasi, string> = {
  "Menunggu Verifikasi": "bg-[#fff4dd] text-[#7a4d00]",
  "Lolos Administrasi": "bg-[#e3f4ea] text-[#17623c]",
  "Perlu Perbaikan": "bg-[#ffeadb] text-[#8f3d0b]",
  Ditolak: "bg-[#fde7e7] text-[#9b2323]",
};

const BADGE_CPMK: Record<StatusCPMK, string> = {
  "Menunggu Verifikasi": "bg-[#fff4dd] text-[#7a4d00]",
  Disetujui: "bg-[#e3f4ea] text-[#17623c]",
  "Perlu Perbaikan": "bg-[#ffeadb] text-[#8f3d0b]",
};

function getInitials(n: string) {
  return n
    .replace(/^(Dr\.|Ir\.)\s*/, "")
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("");
}

export default function AdminDashboardPage() {
  const [navOpen, setNavOpen] = useState(true);
  const [tab, setTab] = useState<MainTab>("akun");

  // ============ STATE: AKUN ============
  const [mhsList, setMhsList] = useState<AkunMahasiswa[]>(BASE_MHS);
  const [dsnList, setDsnList] = useState<AkunDosen[]>(BASE_DSN);
  const [role, setRole] = useState<RoleTab>("mhs");
  const [aq, setAq] = useState("");
  const [afil, setAfil] = useState<"Semua" | "Aktif" | "Nonaktif">("Semua");
  const [form, setForm] = useState<FormState | null>(null);
  const [formErr, setFormErr] = useState("");
  const [accMsg, setAccMsg] = useState<FeedbackMsg | null>(null);
  const [selMhsId, setSelMhsId] = useState<number | null>(null);
  const [assignDpaVal, setAssignDpaVal] = useState<string>(D1);

  // ============ STATE: PROGRAM ============
  const [progList, setProgList] = useState<ProgramMagang[]>(BASE_PROGRAMS);
  const [pform, setPform] = useState<ProgFormState | null>(null);
  const [pFormErr, setPFormErr] = useState("");
  const [pMsg, setPMsg] = useState<FeedbackMsg | null>(null);

  // ============ STATE: VERIFIKASI ADMINISTRASI ============
  const [vover, setVover] = useState<
    Record<number, { status: StatusVerifikasi; note: string }>
  >({});
  const [vchecked, setVchecked] = useState<Record<string, boolean>>({});
  const [vnotes, setVnotes] = useState<Record<number, string>>({});
  const [vmsg, setVmsg] = useState<FeedbackMsg | null>(null);
  const [vsel, setVsel] = useState<number>(1);
  const [vfil, setVfil] = useState<"Semua" | StatusVerifikasi>("Semua");
  const [viewing, setViewing] = useState<{
    key: string;
    name: string;
    file: string;
  } | null>(null);

  // ============ STATE: VERIFIKASI CPMK & MATKUL ============
  const [cpmkOver, setCpmkOver] = useState<
    Record<number, { status: StatusCPMK; note: string }>
  >({});
  const [cpmkChecked, setCpmkChecked] = useState<Record<string, boolean>>({});
  const [cpmkNotes, setCpmkNotes] = useState<Record<number, string>>({});
  const [cpmkMsg, setCpmkMsg] = useState<FeedbackMsg | null>(null);
  const [cpmkSel, setCpmkSel] = useState<number>(1);
  const [cpmkFil, setCpmkFil] = useState<"Semua" | StatusCPMK>("Semua");

  // ============ STATE: RIWAYAT ============
  const [rq, setRq] = useState("");
  const [rfil, setRfil] = useState<"Semua" | "Berlangsung" | "Selesai">("Semua");
  const [rsel, setRsel] = useState<number>(0);

  // Derived: Verifikasi Administrasi
  const vers: VerifikasiItem[] = BASE_VER.map((b) => {
    const o = vover[b.id];
    return o ? { ...b, status: o.status, note: o.note } : b;
  });
  const cVer = vers.filter((x) => x.status === PEND).length;

  // Derived: CPMK
  const cpmks: VerifikasiCPMK[] = BASE_CPMK.map((b) => {
    const o = cpmkOver[b.id];
    return o ? { ...b, status: o.status, note: o.note } : b;
  });
  const cCpmk = cpmks.filter((x) => x.status === "Menunggu Verifikasi").length;

  // Derived: Ringkasan
  const aktifM = mhsList.filter((x) => x.aktif).length;
  const aktifD = dsnList.filter((x) => x.aktif).length;
  const aktifP = progList.filter((x) => x.aktif).length;

  // Derived: Akun
  const isMhs = role === "mhs";
  const curAccList = isMhs ? mhsList : dsnList;
  const filteredAcc = curAccList.filter(
    (a) =>
      (afil === "Semua" || (afil === "Aktif") === a.aktif) &&
      (!aq.trim() ||
        `${a.nama} ${a.nomor} ${a.email}`
          .toLowerCase()
          .includes(aq.toLowerCase().trim()))
  );
  const selectedMhs =
    isMhs && selMhsId ? mhsList.find((m) => m.id === selMhsId) || null : null;

  // Derived: Verifikasi Administrasi Detail
  const vFiltered = vers.filter((x) => vfil === "Semua" || x.status === vfil);
  const vCur = vers.find((x) => x.id === vsel) || vers[0];
  const vIsPending = vCur.status === PEND;
  const vIsDecided = !vIsPending;
  const vFirst = vCur.nama.split(" ")[0];
  const vDocDefs = [
    { name: "Letter of Acceptance (LoA)", file: `LoA_${vFirst}.pdf` },
    { name: "Kartu Hasil Studi (KHS)", file: `KHS_${vFirst}.pdf` },
    { name: "Surat Permohonan Magang", file: `Surat_Permohonan_${vFirst}.pdf` },
    { name: "Curriculum Vitae", file: `CV_${vFirst}.pdf` },
  ];
  const vAllChecked = vDocDefs.every((_, i) => !!vchecked[`${vCur.id}:${i}`]);
  const activeViewing =
    viewing && viewing.key.startsWith(`${vCur.id}:`) ? viewing : null;

  // Derived: Verifikasi CPMK Detail
  const cpmkFiltered = cpmks.filter(
    (x) => cpmkFil === "Semua" || x.status === cpmkFil
  );
  const cpmkCur = cpmks.find((x) => x.id === cpmkSel) || cpmks[0];
  const cpmkIsPending = cpmkCur.status === "Menunggu Verifikasi";
  const cpmkAllChecked = cpmkCur.items.every(
    (_, i) => !!cpmkChecked[`${cpmkCur.id}:${i}`]
  );

  // Derived: Riwayat
  const rFiltered = BASE_RIW.filter(
    (x) =>
      (rfil === "Semua" || x.status === rfil) &&
      (!rq.trim() ||
        `${x.nama} ${x.nim} ${x.program} ${x.org}`
          .toLowerCase()
          .includes(rq.toLowerCase().trim()))
  );
  const rCur = BASE_RIW.find((x) => x.id === rsel) || BASE_RIW[0];

  // Handlers: Sidebar quick actions
  const openCreateDosen = () => {
    setTab("akun");
    setRole("dsn");
    setSelMhsId(null);
    setForm({
      id: null,
      role: "dsn",
      nama: "",
      nomor: "",
      email: "",
      prodi: TI,
      dpa: D1,
    });
    setFormErr("");
    setAccMsg(null);
  };

  const openListDosen = () => {
    setTab("akun");
    setRole("dsn");
    setSelMhsId(null);
    setForm(null);
    setFormErr("");
    setAccMsg(null);
  };

  const openListMhs = () => {
    setTab("akun");
    setRole("mhs");
    setForm(null);
    setFormErr("");
    setAccMsg(null);
  };

  // Handlers: Save Form Akun
  const handleSaveForm = () => {
    if (!form) return;
    const word = form.role === "mhs" ? "NIM" : "NIDN";
    const nama = form.nama.trim();
    const nomor = form.nomor.trim();
    const email = form.email.trim();
    if (!nama || !nomor || !email) {
      setFormErr(`Lengkapi nama, ${word}, dan email sebelum menyimpan.`);
      return;
    }
    if (!email.includes("@")) {
      setFormErr("Format email belum benar.");
      return;
    }

    if (form.role === "mhs") {
      if (mhsList.some((x) => x.nomor === nomor && x.id !== form.id)) {
        setFormErr(`${word} ini sudah terdaftar di sistem.`);
        return;
      }
      if (form.id) {
        setMhsList((prev) =>
          prev.map((x) =>
            x.id === form.id
              ? { ...x, nama, nomor, email, prodi: form.prodi, dpa: form.dpa }
              : x
          )
        );
        setAccMsg({ kind: "ok", text: `Data akun ${nama} diperbarui.` });
      } else {
        const nid = mhsList.reduce((m, x) => Math.max(m, x.id), 0) + 1;
        setMhsList((prev) => [
          ...prev,
          { id: nid, nama, nomor, email, prodi: form.prodi, dpa: form.dpa, aktif: true },
        ]);
        setAccMsg({
          kind: "ok",
          text: `Akun baru untuk ${nama} berhasil dibuat. Kata sandi awal dikirim ke ${email}.`,
        });
      }
    } else {
      if (dsnList.some((x) => x.nomor === nomor && x.id !== form.id)) {
        setFormErr(`${word} ini sudah terdaftar di sistem.`);
        return;
      }
      if (form.id) {
        const old = dsnList.find((x) => x.id === form.id);
        setDsnList((prev) =>
          prev.map((x) =>
            x.id === form.id ? { ...x, nama, nomor, email, prodi: form.prodi } : x
          )
        );
        if (old && old.nama !== nama) {
          setMhsList((prev) =>
            prev.map((m) => (m.dpa === old.nama ? { ...m, dpa: nama } : m))
          );
        }
        setAccMsg({ kind: "ok", text: `Data akun ${nama} diperbarui.` });
      } else {
        const nid = dsnList.reduce((m, x) => Math.max(m, x.id), 0) + 1;
        setDsnList((prev) => [
          ...prev,
          { id: nid, nama, nomor, email, prodi: form.prodi, aktif: true },
        ]);
        setAccMsg({
          kind: "ok",
          text: `Akun dosen baru untuk ${nama} berhasil dibuat. Kata sandi awal dikirim ke ${email}.`,
        });
      }
    }
    setForm(null);
    setFormErr("");
  };

  // Handlers: Assign DPA dari detail mahasiswa
  const handleAssignDpa = (mhs: AkunMahasiswa) => {
    setMhsList((prev) =>
      prev.map((m) => (m.id === mhs.id ? { ...m, dpa: assignDpaVal } : m))
    );
    setAccMsg({
      kind: "ok",
      text: `Dosen Pembimbing Akademik (DPA) untuk ${mhs.nama} berhasil ditetapkan ke ${assignDpaVal}.`,
    });
  };

  // Handlers: Program
  const handleSaveProg = () => {
    if (!pform) return;
    const nama = pform.nama.trim();
    const instansi = pform.instansi.trim();
    const periode = pform.periode.trim();
    const syarat = pform.syarat.trim();
    const link = pform.link.trim();
    if (!nama || !instansi || !periode || !syarat) {
      setPFormErr(
        "Informasi program belum lengkap. Isi nama program, instansi, periode, dan persyaratan."
      );
      return;
    }
    if (pform.id) {
      setProgList((prev) =>
        prev.map((x) =>
          x.id === pform.id ? { ...x, nama, instansi, periode, syarat, link } : x
        )
      );
      setPMsg({ kind: "ok", text: `Program ${nama} diperbarui.` });
    } else {
      const nid = progList.reduce((m, x) => Math.max(m, x.id), 0) + 1;
      setProgList((prev) => [
        ...prev,
        { id: nid, nama, instansi, periode, syarat, link, aktif: true },
      ]);
      setPMsg({
        kind: "ok",
        text: `Program ${nama} ditambahkan dan langsung tampil di daftar program mahasiswa.`,
      });
    }
    setPform(null);
    setPFormErr("");
  };

  // Handlers: Verifikasi Administrasi
  const handleVApprove = () => {
    if (!vAllChecked) {
      setVmsg({
        kind: "err",
        text: "Centang semua dokumen yang sudah diperiksa sebelum meloloskan administrasi.",
      });
      return;
    }
    const note = (vnotes[vCur.id] || "").trim() || "Seluruh dokumen lengkap dan sesuai.";
    setVover((prev) => ({ ...prev, [vCur.id]: { status: "Lolos Administrasi", note } }));
    setVmsg({
      kind: "ok",
      text: "Tersimpan: Lolos Administrasi. Notifikasi dikirim ke mahasiswa.",
    });
  };

  const handleVRevise = () => {
    const note = (vnotes[vCur.id] || "").trim();
    if (!note) {
      setVmsg({
        kind: "err",
        text: "Isi catatan agar mahasiswa tahu dokumen apa yang perlu diperbaiki.",
      });
      return;
    }
    setVover((prev) => ({ ...prev, [vCur.id]: { status: "Perlu Perbaikan", note } }));
    setVmsg({
      kind: "ok",
      text: "Tersimpan: Perlu Perbaikan. Notifikasi dikirim ke mahasiswa.",
    });
  };

  // Handlers: Verifikasi CPMK
  const handleCpmkApprove = () => {
    if (!cpmkAllChecked) {
      setCpmkMsg({
        kind: "err",
        text: "Centang seluruh mata kuliah & pemetaan CPMK sebelum menyetujui.",
      });
      return;
    }
    const note =
      (cpmkNotes[cpmkCur.id] || "").trim() ||
      "Seluruh pemetaan CPMK dan mata kuliah telah sesuai.";
    setCpmkOver((prev) => ({ ...prev, [cpmkCur.id]: { status: "Disetujui", note } }));
    setCpmkMsg({
      kind: "ok",
      text: "Konversi CPMK & mata kuliah disetujui. Notifikasi dikirim ke mahasiswa.",
    });
  };

  const handleCpmkRevise = () => {
    const note = (cpmkNotes[cpmkCur.id] || "").trim();
    if (!note) {
      setCpmkMsg({
        kind: "err",
        text: "Isi catatan perbaikan agar mahasiswa tahu CPMK/mata kuliah mana yang perlu disesuaikan.",
      });
      return;
    }
    setCpmkOver((prev) => ({
      ...prev,
      [cpmkCur.id]: { status: "Perlu Perbaikan", note },
    }));
    setCpmkMsg({
      kind: "ok",
      text: "Permintaan perbaikan CPMK tersimpan dan dikirim ke mahasiswa.",
    });
  };

  return (
    <div className="min-h-screen bg-[#f3f6fb] font-sans text-[13px] leading-[1.45] text-[#1e293b]">
      {/* HEADER */}
      <header className="flex h-[52px] items-stretch border-b border-[#e5eaf1] bg-white">
        <div
          className={`shrink-0 bg-white transition-all ${
            navOpen ? "w-[240px] border-r border-[#e5eaf1]" : "w-0"
          }`}
        />
        <div className="flex min-w-0 flex-1 items-center justify-between px-5">
          <button
            type="button"
            aria-label="Buka atau tutup menu"
            onClick={() => setNavOpen((v) => !v)}
            className="-ml-3 flex h-11 w-11 cursor-pointer items-center justify-center border-0 bg-transparent"
          >
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              className="h-[18px] w-[18px] fill-none stroke-[#475569] stroke-2"
              strokeLinecap="round"
            >
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>

          <div className="flex min-w-0 items-center gap-3.5">
            <button
              type="button"
              aria-label="Notifikasi, lihat verifikasi yang menunggu"
              onClick={() => {
                const first = vers.find((x) => x.status === PEND);
                setTab("ver");
                setVfil(PEND);
                if (first) setVsel(first.id);
                setVmsg(null);
                setViewing(null);
              }}
              className="relative flex h-11 w-11 cursor-pointer items-center justify-center border-0 bg-transparent"
            >
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                className="h-[17px] w-[17px] fill-none stroke-[#475569]"
                strokeWidth={1.8}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z" />
                <path d="M10 20a2 2 0 0 0 4 0" />
              </svg>
              {(cVer > 0 || cCpmk > 0) && (
                <span className="absolute right-[11px] top-[10px] h-2 w-2 rounded-full border-2 border-white bg-[#d64545]" />
              )}
            </button>

            <div className="flex min-w-0 items-center gap-2">
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                className="h-4 w-4 shrink-0 fill-[#1a7bd9]"
              >
                <circle cx="12" cy="8" r="4" />
                <path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7z" />
              </svg>
              <span className="truncate text-[11px] font-bold tracking-[0.02em] text-[#0f172a]">
                SARI WULANDARI, S.KOM.
              </span>
              <span className="rounded bg-[#e6f1fe] px-[7px] py-[2px] text-[10px] font-bold text-[#0b5cb0]">
                ADMIN
              </span>
            </div>
          </div>
        </div>
      </header>

      <div className="flex flex-wrap items-stretch">
        {/* SIDEBAR */}
        {navOpen && (
          <nav
            aria-label="Menu utama"
            className="w-[240px] shrink-0 border-r border-[#e5eaf1] bg-white px-3 pb-6 pt-4"
          >
            <div className="px-2.5 pb-1.5 text-[10px] font-bold tracking-[0.06em] text-[#5b6b7e]">
              HALAMAN
            </div>
            <SidebarBtn label="Dashboard" active={tab === "akun" && !form} stroke="#1a7bd9" onClick={() => setTab("akun")}>
              <rect x="3" y="3" width="7" height="9" rx="1" />
              <rect x="14" y="3" width="7" height="5" rx="1" />
              <rect x="14" y="12" width="7" height="9" rx="1" />
              <rect x="3" y="16" width="7" height="5" rx="1" />
            </SidebarBtn>

            <div className="px-2.5 pb-1.5 pt-[18px] text-[10px] font-bold tracking-[0.06em] text-[#5b6b7e]">
              MANAJEMEN AKUN
            </div>
            <SidebarBtn
              label="Buat Akun Dosen"
              active={tab === "akun" && !!form && form.role === "dsn" && !form.id}
              stroke="#0f6fd1"
              onClick={openCreateDosen}
            >
              <circle cx="9" cy="8" r="3.5" />
              <path d="M2.5 20c0-3.5 3-6 6.5-6s6.5 2.5 6.5 6" />
              <path d="M19 8v6M16 11h6" />
            </SidebarBtn>
            <SidebarBtn
              label="List Akun Dosen"
              active={tab === "akun" && role === "dsn" && !form}
              stroke="#2f6fb5"
              onClick={openListDosen}
            >
              <circle cx="9" cy="8" r="3.5" />
              <path d="M2.5 20c0-3.5 3-6 6.5-6s6.5 2.5 6.5 6" />
              <path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14c2 .7 3.5 2.7 3.5 6" />
            </SidebarBtn>
            <SidebarBtn
              label="List Akun Mahasiswa"
              active={tab === "akun" && role === "mhs" && !form}
              stroke="#17708f"
              onClick={openListMhs}
            >
              <circle cx="12" cy="8" r="4" />
              <path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" />
            </SidebarBtn>

            <div className="px-2.5 pb-1.5 pt-[18px] text-[10px] font-bold tracking-[0.06em] text-[#5b6b7e]">
              VERIFIKASI &amp; MAGANG
            </div>
            <SidebarBtn
              label="Verifikasi CPMK & Matkul"
              active={tab === "cpmk"}
              stroke="#6a4fd0"
              badge={cCpmk > 0 ? cCpmk : undefined}
              onClick={() => setTab("cpmk")}
            >
              <path d="M4 5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2z" />
              <path d="M9 9h6M9 13h4" />
            </SidebarBtn>
            <SidebarBtn
              label="Verifikasi Pengajuan Magang"
              active={tab === "ver"}
              stroke="#c0403c"
              badge={cVer > 0 ? cVer : undefined}
              onClick={() => setTab("ver")}
            >
              <path d="M6 3h8l4 4v14H6z" />
              <path d="M14 3v4h4M9 14l2 2 4-4" />
            </SidebarBtn>
            <SidebarBtn
              label="Program Magang"
              active={tab === "prog"}
              stroke="#2a9d62"
              onClick={() => setTab("prog")}
            >
              <rect x="3" y="7" width="18" height="13" rx="2" />
              <path d="M9 7V4h6v3M3 13h18" />
            </SidebarBtn>
            <SidebarBtn
              label="Riwayat Magang"
              active={tab === "riw"}
              stroke="#e08a1e"
              onClick={() => setTab("riw")}
            >
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3 2" />
            </SidebarBtn>
          </nav>
        )}

        {/* ISI HALAMAN */}
        <main className="min-w-0 flex-[999_1_560px] p-6">
          <div className="flex max-w-[1200px] flex-col gap-7">
            {/* Judul */}
            <div className="min-w-0">
              <div className="mb-1 text-xs text-[#5b6b7e]">
                Layanan Admin / Magang
              </div>
              <h1 className="m-0 text-[22px] font-bold leading-[1.25] text-[#0f172a]">
                Panel Admin / Staff Prodi
              </h1>
              <p className="mt-1.5 max-w-[740px] text-[13px] text-[#475569]">
                Kelola akun dosen dan mahasiswa, tetapkan Dosen Pembimbing
                Akademik (DPA), verifikasi pemetaan CPMK dan mata kuliah, serta
                verifikasi pengajuan magang yang telah melalui screening DPA.
              </p>
            </div>

            {/* Statistik */}
            <section aria-labelledby="h-stat">
              <div className="mb-3 flex items-center gap-2">
                <span className="h-3.5 w-[3px] rounded-sm bg-[#0f6fd1]" />
                <h2
                  id="h-stat"
                  className="m-0 text-sm font-bold text-[#0f172a]"
                >
                  Ringkasan Sistem
                </h2>
              </div>
              <div className="flex flex-wrap gap-3.5">
                <StatCard bg="bg-[#17708f]" label="Akun Mahasiswa" value={mhsList.length} sub={`${aktifM} akun aktif`}>
                  <circle cx="12" cy="8" r="4" />
                  <path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" />
                </StatCard>
                <StatCard bg="bg-[#2f6fb5]" label="Akun Dosen (DPA)" value={dsnList.length} sub={`${aktifD} akun aktif`}>
                  <circle cx="9" cy="8" r="3.5" />
                  <path d="M2.5 20c0-3.5 3-6 6.5-6s6.5 2.5 6.5 6" />
                  <path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14c2 .7 3.5 2.7 3.5 6" />
                </StatCard>
                <StatCard bg="bg-[#6a4fd0]" label="Verifikasi CPMK" value={cCpmk} sub="menunggu persetujuan">
                  <path d="M4 5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2z" />
                  <path d="M9 9h6M9 13h4" />
                </StatCard>
                <StatCard bg="bg-[#c0403c]" label="Perlu Verifikasi" value={cVer} sub="pengajuan lolos screening">
                  <path d="M6 3h8l4 4v14H6z" />
                  <path d="M14 3v4h4M9 14l2 2 4-4" />
                </StatCard>
              </div>
            </section>

            {/* Tab Navigation */}
            <div>
              <div
                role="tablist"
                aria-label="Menu panel admin"
                className="flex flex-wrap gap-1 border-b border-[#dbe3ee]"
              >
                {(
                  [
                    { key: "akun", label: "Kelola Akun" },
                    {
                      key: "cpmk",
                      label: `Verifikasi CPMK & Matkul${cCpmk > 0 ? ` (${cCpmk})` : ""}`,
                    },
                    {
                      key: "ver",
                      label: `Verifikasi Magang${cVer > 0 ? ` (${cVer})` : ""}`,
                    },
                    { key: "prog", label: "Program Magang" },
                    { key: "riw", label: "Riwayat Magang" },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    role="tab"
                    aria-selected={tab === t.key}
                    onClick={() => setTab(t.key)}
                    className={`-mb-px min-h-[44px] cursor-pointer border-0 bg-transparent px-4 text-[13px] transition ${
                      tab === t.key
                        ? "border-b-[3px] border-[#0f6fd1] font-bold text-[#0b5cb0]"
                        : "border-b-[3px] border-transparent font-semibold text-[#475569] hover:text-[#0f172a]"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* ============ TAB: KELOLA AKUN ============ */}
              {tab === "akun" && (
                <section
                  aria-labelledby="h-akun"
                  className="mt-5 rounded-[10px] border border-[#e5eaf1] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,.04)]"
                >
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <h2 id="h-akun" className="m-0 text-sm font-bold text-[#0f172a]">
                        Kelola Akun Pengguna
                      </h2>
                      <p className="mt-1 text-xs text-[#475569]">
                        {isMhs
                          ? "Klik salah satu baris mahasiswa untuk melihat detail dan menetapkan Dosen Pembimbing Akademik (DPA)."
                          : "Tambah, ubah, atur ulang kata sandi, atau nonaktifkan akun dosen."}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setForm({
                          id: null,
                          role,
                          nama: "",
                          nomor: "",
                          email: "",
                          prodi: TI,
                          dpa: D1,
                        });
                        setFormErr("");
                        setAccMsg(null);
                      }}
                      className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border-0 bg-[#0f6fd1] px-4 text-[13px] font-semibold text-white hover:opacity-90"
                    >
                      <svg viewBox="0 0 24 24" aria-hidden="true" className="h-3.5 w-3.5 fill-none stroke-white stroke-[2.4]" strokeLinecap="round">
                        <path d="M12 5v14M5 12h14" />
                      </svg>
                      {isMhs ? "Tambah Akun Mahasiswa" : "Tambah Akun Dosen"}
                    </button>
                  </div>

                  <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3">
                    <div role="group" aria-label="Jenis akun" className="flex rounded-[10px] bg-[#eef2f7] p-[3px]">
                      {(
                        [
                          { key: "mhs", label: `Akun Mahasiswa (${mhsList.length})` },
                          { key: "dsn", label: `Akun Dosen (${dsnList.length})` },
                        ] as const
                      ).map((r) => (
                        <button
                          key={r.key}
                          type="button"
                          aria-pressed={role === r.key}
                          onClick={() => {
                            setRole(r.key);
                            setForm(null);
                            setFormErr("");
                            setAccMsg(null);
                            setSelMhsId(null);
                          }}
                          className={`min-h-[38px] cursor-pointer rounded-lg border-0 px-4 text-xs transition ${
                            role === r.key
                              ? "bg-white font-bold text-[#0b5cb0] shadow-[0_1px_2px_rgba(15,23,42,.12)]"
                              : "bg-transparent font-semibold text-[#475569]"
                          }`}
                        >
                          {r.label}
                        </button>
                      ))}
                    </div>

                    <label className="flex h-10 min-w-[260px] items-center gap-2 rounded-lg border border-[#cbd5e1] bg-white px-3">
                      <svg viewBox="0 0 24 24" aria-hidden="true" className="h-[15px] w-[15px] shrink-0 fill-none stroke-[#64748b] stroke-2" strokeLinecap="round">
                        <circle cx="11" cy="11" r="7" />
                        <path d="M20 20l-3.5-3.5" />
                      </svg>
                      <span className="sr-only">Cari nama, nomor induk, atau email</span>
                      <input
                        type="search"
                        value={aq}
                        onChange={(e) => setAq(e.target.value)}
                        placeholder="Cari nama, nomor induk, atau email"
                        className="min-w-0 flex-1 border-0 bg-transparent text-[13px] text-[#1e293b] outline-none"
                      />
                    </label>
                  </div>

                  <div className="mb-3.5 flex flex-wrap gap-1.5">
                    {(["Semua", "Aktif", "Nonaktif"] as const).map((name) => (
                      <button
                        key={name}
                        type="button"
                        onClick={() => setAfil(name)}
                        className={`min-h-[36px] cursor-pointer rounded-full border px-3.5 text-xs font-semibold ${
                          name === afil
                            ? "border-[#0f6fd1] bg-[#0f6fd1] text-white"
                            : "border-[#cbd5e1] bg-white text-[#334155]"
                        }`}
                      >
                        {name}
                      </button>
                    ))}
                  </div>

                  {accMsg && (
                    <div
                      role="status"
                      className={`mb-3.5 rounded-lg px-3 py-2.5 text-xs font-semibold ${
                        accMsg.kind === "err"
                          ? "bg-[#fde7e7] text-[#9b2323]"
                          : "bg-[#e3f4ea] text-[#17623c]"
                      }`}
                    >
                      {accMsg.text}
                    </div>
                  )}

                  {/* FORM TAMBAH / UBAH AKUN */}
                  {form && (
                    <div className="mb-4 rounded-[10px] border border-[#cfe0f5] bg-[#f5f9ff] p-4">
                      <button
                        type="button"
                        onClick={() => {
                          setForm(null);
                          setFormErr("");
                        }}
                        className="mb-2.5 inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#cbd5e1] bg-white px-3.5 text-[13px] font-semibold text-[#334155]"
                      >
                        ← Kembali
                      </button>
                      <h3 className="m-0 mb-3 text-sm font-bold text-[#0f172a]">
                        {form.id ? "Ubah Akun " : "Tambah Akun "}
                        {form.role === "mhs" ? "Mahasiswa" : "Dosen"}
                      </h3>
                      <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3">
                        <div>
                          <label htmlFor="f-nama" className="mb-1.5 block text-xs font-semibold text-[#334155]">
                            Nama lengkap
                          </label>
                          <input
                            id="f-nama"
                            type="text"
                            value={form.nama}
                            onChange={(e) => setForm({ ...form, nama: e.target.value })}
                            className="h-10 w-full rounded-lg border border-[#cbd5e1] bg-white px-3 text-[13px] text-[#1e293b]"
                          />
                        </div>
                        <div>
                          <label htmlFor="f-nomor" className="mb-1.5 block text-xs font-semibold text-[#334155]">
                            {form.role === "mhs" ? "NIM" : "NIDN"}
                          </label>
                          <input
                            id="f-nomor"
                            type="text"
                            value={form.nomor}
                            onChange={(e) => setForm({ ...form, nomor: e.target.value })}
                            className="h-10 w-full rounded-lg border border-[#cbd5e1] bg-white px-3 text-[13px] text-[#1e293b]"
                          />
                        </div>
                        <div>
                          <label htmlFor="f-email" className="mb-1.5 block text-xs font-semibold text-[#334155]">
                            Email
                          </label>
                          <input
                            id="f-email"
                            type="email"
                            value={form.email}
                            onChange={(e) => setForm({ ...form, email: e.target.value })}
                            className="h-10 w-full rounded-lg border border-[#cbd5e1] bg-white px-3 text-[13px] text-[#1e293b]"
                          />
                        </div>
                        <div>
                          <label htmlFor="f-prodi" className="mb-1.5 block text-xs font-semibold text-[#334155]">
                            Program studi
                          </label>
                          <select
                            id="f-prodi"
                            value={form.prodi}
                            onChange={(e) => setForm({ ...form, prodi: e.target.value })}
                            className="h-10 w-full rounded-lg border border-[#cbd5e1] bg-white px-2.5 text-[13px] text-[#1e293b]"
                          >
                            <option value="Teknik Informatika">Teknik Informatika</option>
                            <option value="Sistem Informasi">Sistem Informasi</option>
                          </select>
                        </div>
                        {form.role === "mhs" && (
                          <div>
                            <label htmlFor="f-dpa" className="mb-1.5 block text-xs font-semibold text-[#334155]">
                              Dosen Pembimbing Akademik (DPA)
                            </label>
                            <select
                              id="f-dpa"
                              value={form.dpa}
                              onChange={(e) => setForm({ ...form, dpa: e.target.value })}
                              className="h-10 w-full rounded-lg border border-[#cbd5e1] bg-white px-2.5 text-[13px] text-[#1e293b]"
                            >
                              {dsnList
                                .filter((d) => d.aktif)
                                .map((d) => (
                                  <option key={d.id} value={d.nama}>
                                    {d.nama}
                                  </option>
                                ))}
                            </select>
                          </div>
                        )}
                      </div>
                      {formErr && (
                        <div role="alert" className="mt-3 rounded-lg bg-[#fde7e7] px-3 py-2.5 text-xs font-semibold text-[#9b2323]">
                          {formErr}
                        </div>
                      )}
                      <div className="mt-3.5 flex flex-wrap gap-2.5">
                        <button
                          type="button"
                          onClick={handleSaveForm}
                          className="min-h-[44px] cursor-pointer rounded-lg border-0 bg-[#0f6fd1] px-5 text-[13px] font-semibold text-white hover:opacity-90"
                        >
                          Simpan Akun
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setForm(null);
                            setFormErr("");
                          }}
                          className="min-h-[44px] cursor-pointer rounded-lg border border-[#cbd5e1] bg-white px-5 text-[13px] font-semibold text-[#334155]"
                        >
                          Batal
                        </button>
                      </div>
                    </div>
                  )}

                  {/* DETAIL MAHASISWA + ASSIGN DPA */}
                  {selectedMhs && (
                    <div className="mb-4 rounded-[10px] border border-[#cfe0f5] bg-[#f5f9ff] p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#e6f1fe] text-xs font-bold text-[#0b5cb0]">
                            {getInitials(selectedMhs.nama)}
                          </span>
                          <div>
                            <h3 className="m-0 text-sm font-bold text-[#0f172a]">
                              Detail Mahasiswa: {selectedMhs.nama}
                            </h3>
                            <p className="m-0 text-xs text-[#475569]">
                              {selectedMhs.nomor} · {selectedMhs.prodi}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelMhsId(null)}
                          className="min-h-[36px] cursor-pointer rounded-lg border border-[#cbd5e1] bg-white px-3.5 text-xs font-semibold text-[#334155]"
                        >
                          Tutup
                        </button>
                      </div>

                      <div className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3 rounded-lg border border-[#e5eaf1] bg-white p-3.5">
                        <div>
                          <div className="text-[11px] text-[#5b6b7e]">Email</div>
                          <div className="break-all text-xs font-semibold text-[#0f172a]">
                            {selectedMhs.email}
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-[#5b6b7e]">Status Akun</div>
                          <div className="text-xs font-semibold text-[#0f172a]">
                            {selectedMhs.aktif ? "Aktif" : "Nonaktif"}
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-[#5b6b7e]">DPA Saat Ini</div>
                          <div className="text-xs font-semibold text-[#0f172a]">
                            {selectedMhs.dpa}
                          </div>
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap items-end gap-2.5">
                        <div className="min-w-[260px] flex-1">
                          <label
                            htmlFor="assign-dpa"
                            className="mb-1.5 block text-xs font-semibold text-[#334155]"
                          >
                            Assign / Ganti Dosen Pembimbing Akademik (DPA)
                          </label>
                          <select
                            id="assign-dpa"
                            value={assignDpaVal}
                            onChange={(e) => setAssignDpaVal(e.target.value)}
                            className="h-10 w-full rounded-lg border border-[#cbd5e1] bg-white px-2.5 text-[13px] text-[#1e293b]"
                          >
                            {dsnList
                              .filter((d) => d.aktif)
                              .map((d) => (
                                <option key={d.id} value={d.nama}>
                                  {d.nama}
                                </option>
                              ))}
                          </select>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleAssignDpa(selectedMhs)}
                          className="min-h-[40px] cursor-pointer rounded-lg border-0 bg-[#257d52] px-4 text-xs font-semibold text-white hover:opacity-90"
                        >
                          Simpan DPA
                        </button>
                      </div>
                    </div>
                  )}

                  {/* TABEL AKUN */}
                  <div className="overflow-x-auto">
                    <div role="table" aria-label="Daftar akun" className="min-w-[980px]">
                      <div
                        role="row"
                        className="grid grid-cols-[2.2fr_1.2fr_2.3fr_1.9fr_0.9fr_2.7fr] gap-3 rounded-lg bg-[#f1f5f9] px-3 py-2.5 text-[11px] font-bold tracking-[0.03em] text-[#475569]"
                      >
                        <div role="columnheader">NAMA</div>
                        <div role="columnheader">{isMhs ? "NIM" : "NIDN"}</div>
                        <div role="columnheader">EMAIL</div>
                        <div role="columnheader">
                          {isMhs ? "DOSEN PEMBIMBING AKADEMIK" : "MAHASISWA BIMBINGAN"}
                        </div>
                        <div role="columnheader">STATUS</div>
                        <div role="columnheader">AKSI</div>
                      </div>

                      {filteredAcc.map((a) => {
                        const bimbingan = mhsList.filter((m) => m.dpa === a.nama).length;
                        const isSelected = isMhs && selMhsId === a.id;
                        return (
                          <div
                            key={`${role}-${a.id}`}
                            role="row"
                            onClick={() => {
                              if (isMhs) {
                                const m = a as AkunMahasiswa;
                                setSelMhsId(m.id);
                                setAssignDpaVal(m.dpa);
                              }
                            }}
                            className={`grid grid-cols-[2.2fr_1.2fr_2.3fr_1.9fr_0.9fr_2.7fr] items-center gap-3 border-b border-[#eef2f7] p-3 text-xs transition ${
                              isMhs ? "cursor-pointer hover:bg-[#f5f9ff]" : ""
                            } ${isSelected ? "bg-[#eef6ff]" : ""}`}
                          >
                            <div role="cell" className="flex min-w-0 items-center gap-2.5">
                              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#e6f1fe] text-[11px] font-bold text-[#0b5cb0]">
                                {getInitials(a.nama)}
                              </span>
                              <span className="font-semibold text-[#0f172a]">{a.nama}</span>
                            </div>
                            <div role="cell" className="text-[#334155]">
                              {a.nomor}
                            </div>
                            <div role="cell" className="break-all text-[#334155]">
                              {a.email}
                            </div>
                            <div role="cell" className="text-[#334155]">
                              {isMhs
                                ? (a as AkunMahasiswa).dpa
                                : `${bimbingan} mahasiswa bimbingan`}
                            </div>
                            <div role="cell">
                              <span
                                className={`inline-block rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                                  a.aktif
                                    ? "bg-[#e3f4ea] text-[#17623c]"
                                    : "bg-[#eef2f7] text-[#475569]"
                                }`}
                              >
                                {a.aktif ? "Aktif" : "Nonaktif"}
                              </span>
                            </div>
                            <div
                              role="cell"
                              className="flex flex-wrap gap-1.5"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setForm({
                                    id: a.id,
                                    role,
                                    nama: a.nama,
                                    nomor: a.nomor,
                                    email: a.email,
                                    prodi: a.prodi,
                                    dpa: isMhs ? (a as AkunMahasiswa).dpa : D1,
                                  });
                                  setFormErr("");
                                  setAccMsg(null);
                                }}
                                className="min-h-[34px] cursor-pointer rounded-lg border border-[#cbd5e1] bg-white px-3 text-xs font-semibold text-[#334155]"
                              >
                                Ubah
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setAccMsg({
                                    kind: "ok",
                                    text: `Tautan atur ulang kata sandi dikirim ke ${a.email}.`,
                                  })
                                }
                                className="min-h-[34px] cursor-pointer rounded-lg border border-[#cbd5e1] bg-white px-3 text-xs font-semibold text-[#334155]"
                              >
                                Reset Sandi
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (isMhs) {
                                    setMhsList((prev) =>
                                      prev.map((x) =>
                                        x.id === a.id ? { ...x, aktif: !x.aktif } : x
                                      )
                                    );
                                  } else {
                                    setDsnList((prev) =>
                                      prev.map((x) =>
                                        x.id === a.id ? { ...x, aktif: !x.aktif } : x
                                      )
                                    );
                                  }
                                  setAccMsg({
                                    kind: "ok",
                                    text: `Akun ${a.nama} ${
                                      a.aktif ? "dinonaktifkan." : "diaktifkan kembali."
                                    }`,
                                  });
                                }}
                                className={`min-h-[34px] cursor-pointer rounded-lg border px-3 text-xs font-semibold ${
                                  a.aktif
                                    ? "border-[#e3b4b4] bg-white text-[#9b2323]"
                                    : "border-[#b5d9c4] bg-white text-[#17623c]"
                                }`}
                              >
                                {a.aktif ? "Nonaktifkan" : "Aktifkan"}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  {filteredAcc.length === 0 && (
                    <div className="px-3 py-7 text-center text-[13px] text-[#475569]">
                      Tidak ada akun yang cocok dengan filter atau pencarian Anda.
                    </div>
                  )}
                </section>
              )}

              {/* ============ TAB: VERIFIKASI CPMK & MATKUL ============ */}
              {tab === "cpmk" && (
                <div className="mt-5 flex flex-wrap items-start gap-5">
                  <section className="min-w-0 max-w-[500px] flex-[1_1_380px] rounded-[10px] border border-[#e5eaf1] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,.04)]">
                    <h2 className="m-0 mb-1 text-sm font-bold text-[#0f172a]">
                      Daftar Pengajuan CPMK &amp; Mata Kuliah
                    </h2>
                    <p className="mb-3 text-xs text-[#475569]">
                      Periksa kesesuaian pemetaan CPMK dan mata kuliah konversi
                      mahasiswa magang.
                    </p>
                    <div className="mb-3 flex flex-wrap gap-1.5">
                      {(["Semua", "Menunggu Verifikasi", "Disetujui", "Perlu Perbaikan"] as const).map(
                        (name) => {
                          const n =
                            name === "Semua"
                              ? cpmks.length
                              : cpmks.filter((x) => x.status === name).length;
                          return (
                            <button
                              key={name}
                              type="button"
                              onClick={() => setCpmkFil(name)}
                              className={`min-h-[34px] cursor-pointer rounded-full border px-3 text-xs font-semibold ${
                                name === cpmkFil
                                  ? "border-[#0f6fd1] bg-[#0f6fd1] text-white"
                                  : "border-[#cbd5e1] bg-white text-[#334155]"
                              }`}
                            >
                              {name} ({n})
                            </button>
                          );
                        }
                      )}
                    </div>
                    <div className="flex flex-col gap-2">
                      {cpmkFiltered.map((c) => {
                        const on = c.id === cpmkSel;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => {
                              setCpmkSel(c.id);
                              setCpmkMsg(null);
                            }}
                            className={`flex w-full cursor-pointer items-center gap-3 rounded-lg p-3 text-left transition ${
                              on
                                ? "border-[1.5px] border-[#0f6fd1] bg-[#eef6ff]"
                                : "border border-[#e5eaf1] bg-white hover:bg-slate-50"
                            }`}
                          >
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#e6f1fe] text-xs font-bold text-[#0b5cb0]">
                              {getInitials(c.nama)}
                            </span>
                            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                              <span className="text-[13px] font-bold text-[#0f172a]">
                                {c.nama}
                              </span>
                              <span className="text-[11px] text-[#5b6b7e]">
                                {c.nim} · {c.items.length} matkul
                              </span>
                              <span className="text-xs text-[#334155]">
                                {c.program} · {c.org}
                              </span>
                            </span>
                            <span
                              className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${BADGE_CPMK[c.status]}`}
                            >
                              {c.status}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  <section className="min-w-0 flex-[1.5_1_480px] rounded-[10px] border border-[#e5eaf1] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,.04)]">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="m-0 text-base font-bold text-[#0f172a]">
                          {cpmkCur.nama}
                        </h2>
                        <div className="text-xs text-[#475569]">
                          {cpmkCur.nim} · DPA: {cpmkCur.dpa}
                        </div>
                      </div>
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${BADGE_CPMK[cpmkCur.status]}`}
                      >
                        {cpmkCur.status}
                      </span>
                    </div>

                    <h3 className="mb-2 mt-5 text-[13px] font-bold text-[#0f172a]">
                      Daftar Pemetaan Mata Kuliah &amp; CPMK
                    </h3>
                    <div className="flex flex-col gap-2">
                      {cpmkCur.items.map((item, idx) => {
                        const key = `${cpmkCur.id}:${idx}`;
                        const isChecked = cpmkIsPending ? !!cpmkChecked[key] : true;
                        return (
                          <label
                            key={key}
                            className="flex cursor-pointer items-start gap-3 rounded-lg border border-[#e5eaf1] p-3"
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              disabled={!cpmkIsPending}
                              onChange={() => {
                                setCpmkChecked((prev) => ({
                                  ...prev,
                                  [key]: !prev[key],
                                }));
                                setCpmkMsg(null);
                              }}
                              className="mt-1 h-[18px] w-[18px] shrink-0 accent-[#257d52]"
                            />
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-[#0f172a]">
                                {item.kode} — {item.namaMk} ({item.sks} SKS)
                              </div>
                              <div className="mt-0.5 text-xs text-[#475569]">
                                {item.cpmk}
                              </div>
                            </div>
                          </label>
                        );
                      })}
                    </div>

                    {cpmkIsPending ? (
                      <>
                        <label
                          htmlFor="cpmk-note"
                          className="mb-1.5 mt-5 block text-xs font-semibold text-[#475569]"
                        >
                          Catatan verifikasi (wajib diisi jika meminta perbaikan)
                        </label>
                        <textarea
                          id="cpmk-note"
                          rows={3}
                          value={cpmkNotes[cpmkCur.id] || ""}
                          onChange={(e) =>
                            setCpmkNotes((prev) => ({
                              ...prev,
                              [cpmkCur.id]: e.target.value,
                            }))
                          }
                          placeholder="Contoh: CPMK pada Basis Data Lanjut belum mencantumkan bukti optimasi query."
                          className="w-full rounded-lg border border-[#cbd5e1] p-2.5 text-[13px] text-[#1e293b]"
                        />
                        {cpmkMsg && (
                          <div
                            role="status"
                            className={`mt-2.5 rounded-lg px-3 py-2.5 text-xs font-semibold ${
                              cpmkMsg.kind === "err"
                                ? "bg-[#fde7e7] text-[#9b2323]"
                                : "bg-[#e3f4ea] text-[#17623c]"
                            }`}
                          >
                            {cpmkMsg.text}
                          </div>
                        )}
                        <div className="mt-3.5 flex flex-wrap gap-2.5">
                          <button
                            type="button"
                            onClick={handleCpmkApprove}
                            className="min-h-[44px] flex-1 cursor-pointer rounded-lg border-0 bg-[#257d52] px-4 text-[13px] font-semibold text-white hover:opacity-90"
                          >
                            Setujui CPMK &amp; Matkul
                          </button>
                          <button
                            type="button"
                            onClick={handleCpmkRevise}
                            className="min-h-[44px] flex-1 cursor-pointer rounded-lg border-[1.5px] border-[#d9731a] bg-white px-4 text-[13px] font-semibold text-[#8f3d0b]"
                          >
                            Minta Perbaikan
                          </button>
                        </div>
                      </>
                    ) : (
                      <>
                        <h3 className="mb-2 mt-5 text-[13px] font-bold text-[#0f172a]">
                          Catatan Hasil Verifikasi
                        </h3>
                        <div className="rounded-lg border border-[#e5eaf1] bg-[#f8fafc] p-3 text-[13px] text-[#334155]">
                          {cpmkCur.note}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setCpmkOver((prev) => ({
                              ...prev,
                              [cpmkCur.id]: {
                                status: "Menunggu Verifikasi",
                                note: "",
                              },
                            }));
                            setCpmkMsg(null);
                          }}
                          className="mt-3 min-h-[40px] cursor-pointer rounded-lg border border-[#cbd5e1] bg-white px-4 text-xs font-semibold text-[#334155]"
                        >
                          Ubah Keputusan
                        </button>
                      </>
                    )}
                  </section>
                </div>
              )}

              {/* ============ TAB: VERIFIKASI ADMINISTRASI (PENGAJUAN MAGANG) ============ */}
              {tab === "ver" && (
                <div className="mt-5 flex flex-wrap items-start gap-5">
                  <section className="min-w-0 max-w-[520px] flex-[1_1_400px] rounded-[10px] border border-[#e5eaf1] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,.04)]">
                    <h2 className="m-0 mb-1 text-sm font-bold text-[#0f172a]">
                      Pengajuan Lolos Screening DPA
                    </h2>
                    <p className="mb-3 text-xs text-[#475569]">
                      Periksa kelengkapan dokumen administrasi sebelum mahasiswa
                      lanjut ke penempatan.
                    </p>
                    <div className="mb-3 flex flex-wrap gap-1.5">
                      {(["Semua", PEND, "Lolos Administrasi", "Perlu Perbaikan"] as const).map(
                        (name) => {
                          const n =
                            name === "Semua"
                              ? vers.length
                              : vers.filter((x) => x.status === name).length;
                          return (
                            <button
                              key={name}
                              type="button"
                              onClick={() => setVfil(name)}
                              className={`min-h-[34px] cursor-pointer rounded-full border px-3 text-xs font-semibold ${
                                name === vfil
                                  ? "border-[#0f6fd1] bg-[#0f6fd1] text-white"
                                  : "border-[#cbd5e1] bg-white text-[#334155]"
                              }`}
                            >
                              {name} ({n})
                            </button>
                          );
                        }
                      )}
                    </div>
                    <div className="flex flex-col gap-2">
                      {vFiltered.map((v) => {
                        const on = v.id === vsel;
                        return (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => {
                              setVsel(v.id);
                              setVmsg(null);
                              setViewing(null);
                            }}
                            className={`flex w-full cursor-pointer items-center gap-3 rounded-lg p-3 text-left transition ${
                              on
                                ? "border-[1.5px] border-[#0f6fd1] bg-[#eef6ff]"
                                : "border border-[#e5eaf1] bg-white hover:bg-slate-50"
                            }`}
                          >
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#e6f1fe] text-xs font-bold text-[#0b5cb0]">
                              {getInitials(v.nama)}
                            </span>
                            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                              <span className="text-[13px] font-bold text-[#0f172a]">
                                {v.nama}
                              </span>
                              <span className="text-[11px] text-[#5b6b7e]">
                                {v.nim} · diajukan {v.tgl}
                              </span>
                              <span className="text-xs text-[#334155]">
                                {v.program} · {v.org}
                              </span>
                            </span>
                            <span
                              className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${BADGE_VER[v.status]}`}
                            >
                              {v.status}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  <section className="min-w-0 flex-[1.5_1_480px] rounded-[10px] border border-[#e5eaf1] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,.04)]">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#e6f1fe] text-sm font-bold text-[#0b5cb0]">
                          {getInitials(vCur.nama)}
                        </span>
                        <div>
                          <h2 className="m-0 text-base font-bold text-[#0f172a]">
                            {vCur.nama}
                          </h2>
                          <div className="text-xs text-[#475569]">
                            {vCur.nim} · {vCur.program}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${BADGE_VER[vCur.status]}`}
                      >
                        {vCur.status}
                      </span>
                    </div>

                    <div className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3 rounded-lg border border-[#eef2f7] bg-[#f8fafc] p-3.5">
                      <div>
                        <div className="text-[11px] text-[#5b6b7e]">Instansi</div>
                        <div className="text-[13px] font-semibold text-[#0f172a]">{vCur.org}</div>
                      </div>
                      <div>
                        <div className="text-[11px] text-[#5b6b7e]">Diajukan</div>
                        <div className="text-[13px] font-semibold text-[#0f172a]">{vCur.tgl}</div>
                      </div>
                      <div>
                        <div className="text-[11px] text-[#5b6b7e]">Hasil screening DPA</div>
                        <div className="text-[13px] font-semibold text-[#0f172a]">{vCur.dpa}</div>
                      </div>
                    </div>

                    <h3 className="mb-1 mt-5 text-[13px] font-bold text-[#0f172a]">
                      Kelengkapan Dokumen Administrasi
                    </h3>
                    <div className="flex flex-col gap-2">
                      {vDocDefs.map((d, i) => {
                        const key = `${vCur.id}:${i}`;
                        const isOn = vIsPending
                          ? !!vchecked[key]
                          : vCur.reviewed
                          ? vCur.reviewed[i]
                          : true;
                        return (
                          <div
                            key={key}
                            className="flex flex-wrap items-center gap-3 rounded-lg border border-[#e5eaf1] px-3 py-2"
                          >
                            <label className="flex min-h-[40px] flex-1 cursor-pointer items-center gap-2.5">
                              <input
                                type="checkbox"
                                checked={isOn}
                                disabled={vIsDecided}
                                onChange={() => {
                                  setVchecked((prev) => ({
                                    ...prev,
                                    [key]: !prev[key],
                                  }));
                                  setVmsg(null);
                                }}
                                className="h-[18px] w-[18px] shrink-0 accent-[#257d52]"
                              />
                              <span>
                                <span className="block text-xs font-semibold text-[#0f172a]">
                                  {d.name}
                                </span>
                                <span className="block text-[11px] text-[#5b6b7e]">
                                  {d.file}
                                </span>
                              </span>
                            </label>
                            <button
                              type="button"
                              onClick={() => setViewing({ key, name: d.name, file: d.file })}
                              className="min-h-[34px] cursor-pointer rounded-lg border border-[#cbd5e1] bg-white px-3 text-xs font-semibold text-[#334155]"
                            >
                              Lihat Berkas
                            </button>
                          </div>
                        );
                      })}
                    </div>

                    {activeViewing && (
                      <div className="mt-3 rounded-lg border border-[#cfe0f5] bg-[#f5f9ff] p-3.5">
                        <div className="text-[13px] font-bold text-[#0f172a]">
                          Pratinjau berkas: {activeViewing.name}
                        </div>
                        <div className="mt-1 text-xs text-[#475569]">
                          {activeViewing.file} · PDF
                        </div>
                        <button
                          type="button"
                          onClick={() => setViewing(null)}
                          className="mt-2 min-h-[34px] cursor-pointer rounded-lg border border-[#cbd5e1] bg-white px-3 text-xs font-semibold text-[#334155]"
                        >
                          Tutup Pratinjau
                        </button>
                      </div>
                    )}

                    {vIsPending ? (
                      <>
                        <label htmlFor="v-catatan" className="mb-1.5 mt-5 block text-xs text-[#475569]">
                          Catatan untuk mahasiswa (wajib jika meminta perbaikan)
                        </label>
                        <textarea
                          id="v-catatan"
                          rows={3}
                          value={vnotes[vCur.id] || ""}
                          onChange={(e) =>
                            setVnotes((prev) => ({
                              ...prev,
                              [vCur.id]: e.target.value,
                            }))
                          }
                          placeholder="Contoh: Letter of Acceptance belum ditandatangani instansi."
                          className="w-full rounded-lg border border-[#cbd5e1] p-2.5 text-[13px] text-[#1e293b]"
                        />
                        {vmsg && (
                          <div
                            role="status"
                            className={`mt-2.5 rounded-lg px-3 py-2.5 text-xs font-semibold ${
                              vmsg.kind === "err"
                                ? "bg-[#fde7e7] text-[#9b2323]"
                                : "bg-[#e3f4ea] text-[#17623c]"
                            }`}
                          >
                            {vmsg.text}
                          </div>
                        )}
                        <div className="mt-3.5 flex flex-wrap gap-2.5">
                          <button
                            type="button"
                            onClick={handleVApprove}
                            className="min-h-[44px] flex-1 cursor-pointer rounded-lg border-0 bg-[#257d52] px-4 text-[13px] font-semibold text-white"
                          >
                            Setujui: Lolos Administrasi
                          </button>
                          <button
                            type="button"
                            onClick={handleVRevise}
                            className="min-h-[44px] flex-1 cursor-pointer rounded-lg border-[1.5px] border-[#d9731a] bg-white px-4 text-[13px] font-semibold text-[#8f3d0b]"
                          >
                            Tolak / Minta Perbaikan
                          </button>
                        </div>
                      </>
                    ) : (
                      <>
                        <h3 className="mb-2 mt-5 text-[13px] font-bold text-[#0f172a]">
                          Hasil Verifikasi
                        </h3>
                        <div className="rounded-lg border border-[#e5eaf1] bg-[#f8fafc] p-3 text-[13px] text-[#334155]">
                          {vCur.note}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setVover((prev) => ({
                              ...prev,
                              [vCur.id]: { status: PEND, note: "" },
                            }));
                            setVmsg(null);
                          }}
                          className="mt-3 min-h-[40px] cursor-pointer rounded-lg border border-[#cbd5e1] bg-white px-4 text-xs font-semibold text-[#334155]"
                        >
                          Ubah Keputusan
                        </button>
                      </>
                    )}
                  </section>
                </div>
              )}

              {/* ============ TAB: PROGRAM MAGANG ============ */}
              {tab === "prog" && (
                <section className="mt-5 rounded-[10px] border border-[#e5eaf1] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,.04)]">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="m-0 text-sm font-bold text-[#0f172a]">
                        Kelola Program Magang ({aktifP} aktif dari {progList.length})
                      </h2>
                      <p className="mt-1 text-xs text-[#475569]">
                        Tambah atau ubah data program dan nonaktifkan program yang sudah ditutup.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setPform({ id: null, nama: "", instansi: "", periode: "", syarat: "", link: "" });
                        setPFormErr("");
                        setPMsg(null);
                      }}
                      className="min-h-[44px] cursor-pointer rounded-lg border-0 bg-[#0f6fd1] px-4 text-[13px] font-semibold text-white"
                    >
                      + Tambah Program
                    </button>
                  </div>

                  {pMsg && (
                    <div role="status" className="mb-3.5 rounded-lg bg-[#e3f4ea] px-3 py-2.5 text-xs font-semibold text-[#17623c]">
                      {pMsg.text}
                    </div>
                  )}

                  {pform && (
                    <div className="mb-4 rounded-[10px] border border-[#cfe0f5] bg-[#f5f9ff] p-4">
                      <h3 className="m-0 mb-3 text-sm font-bold text-[#0f172a]">
                        {pform.id ? "Ubah Program Magang" : "Tambah Program Magang"}
                      </h3>
                      <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3">
                        <input
                          type="text"
                          placeholder="Nama program"
                          value={pform.nama}
                          onChange={(e) => setPform({ ...pform, nama: e.target.value })}
                          className="h-10 rounded-lg border border-[#cbd5e1] bg-white px-3 text-[13px]"
                        />
                        <input
                          type="text"
                          placeholder="Nama instansi"
                          value={pform.instansi}
                          onChange={(e) => setPform({ ...pform, instansi: e.target.value })}
                          className="h-10 rounded-lg border border-[#cbd5e1] bg-white px-3 text-[13px]"
                        />
                        <input
                          type="text"
                          placeholder="Periode (cth: 1 Feb – 31 Jul 2027)"
                          value={pform.periode}
                          onChange={(e) => setPform({ ...pform, periode: e.target.value })}
                          className="h-10 rounded-lg border border-[#cbd5e1] bg-white px-3 text-[13px]"
                        />
                        <input
                          type="text"
                          placeholder="Tautan rekrutmen"
                          value={pform.link}
                          onChange={(e) => setPform({ ...pform, link: e.target.value })}
                          className="h-10 rounded-lg border border-[#cbd5e1] bg-white px-3 text-[13px]"
                        />
                      </div>
                      <textarea
                        rows={2}
                        placeholder="Persyaratan"
                        value={pform.syarat}
                        onChange={(e) => setPform({ ...pform, syarat: e.target.value })}
                        className="mt-3 w-full rounded-lg border border-[#cbd5e1] bg-white p-2.5 text-[13px]"
                      />
                      {pFormErr && (
                        <div className="mt-2 rounded-lg bg-[#fde7e7] px-3 py-2 text-xs font-semibold text-[#9b2323]">
                          {pFormErr}
                        </div>
                      )}
                      <div className="mt-3 flex gap-2">
                        <button
                          type="button"
                          onClick={handleSaveProg}
                          className="min-h-[40px] cursor-pointer rounded-lg border-0 bg-[#0f6fd1] px-4 text-xs font-semibold text-white"
                        >
                          Simpan Program
                        </button>
                        <button
                          type="button"
                          onClick={() => setPform(null)}
                          className="min-h-[40px] cursor-pointer rounded-lg border border-[#cbd5e1] bg-white px-4 text-xs font-semibold text-[#334155]"
                        >
                          Batal
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="overflow-x-auto">
                    <div className="min-w-[920px]">
                      <div className="grid grid-cols-[2fr_1.7fr_1.4fr_2.2fr_0.9fr_1.6fr] gap-3 rounded-lg bg-[#f1f5f9] px-3 py-2.5 text-[11px] font-bold text-[#475569]">
                        <div>PROGRAM</div>
                        <div>INSTANSI</div>
                        <div>PERIODE</div>
                        <div>PERSYARATAN</div>
                        <div>STATUS</div>
                        <div>AKSI</div>
                      </div>
                      {progList.map((p) => (
                        <div
                          key={p.id}
                          className="grid grid-cols-[2fr_1.7fr_1.4fr_2.2fr_0.9fr_1.6fr] items-center gap-3 border-b border-[#eef2f7] p-3 text-xs"
                        >
                          <div>
                            <div className="font-semibold text-[#0f172a]">{p.nama}</div>
                            <div className="text-[11px] text-[#5b6b7e]">{p.link}</div>
                          </div>
                          <div>{p.instansi}</div>
                          <div>{p.periode}</div>
                          <div>{p.syarat}</div>
                          <div>
                            <span
                              className={`inline-block rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                                p.aktif ? "bg-[#e3f4ea] text-[#17623c]" : "bg-[#eef2f7] text-[#475569]"
                              }`}
                            >
                              {p.aktif ? "Aktif" : "Nonaktif"}
                            </span>
                          </div>
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => setPform(p)}
                              className="min-h-[34px] cursor-pointer rounded-lg border border-[#cbd5e1] bg-white px-3 text-xs font-semibold text-[#334155]"
                            >
                              Ubah
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setProgList((prev) =>
                                  prev.map((x) => (x.id === p.id ? { ...x, aktif: !x.aktif } : x))
                                )
                              }
                              className={`min-h-[34px] cursor-pointer rounded-lg border px-3 text-xs font-semibold ${
                                p.aktif
                                  ? "border-[#e3b4b4] bg-white text-[#9b2323]"
                                  : "border-[#b5d9c4] bg-white text-[#17623c]"
                              }`}
                            >
                              {p.aktif ? "Nonaktifkan" : "Aktifkan"}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>
              )}

              {/* ============ TAB: RIWAYAT MAGANG ============ */}
              {tab === "riw" && (
                <section className="mt-5 rounded-[10px] border border-[#e5eaf1] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,.04)]">
                  <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="m-0 text-sm font-bold text-[#0f172a]">
                        Riwayat Kegiatan Magang Mahasiswa
                      </h2>
                      <p className="mt-1 text-xs text-[#475569]">
                        Rekap program, instansi, periode, status, dan hasil konversi SKS.
                      </p>
                    </div>
                    <input
                      type="search"
                      value={rq}
                      onChange={(e) => setRq(e.target.value)}
                      placeholder="Cari mahasiswa, program, atau instansi"
                      className="h-10 min-w-[260px] rounded-lg border border-[#cbd5e1] px-3 text-[13px]"
                    />
                  </div>
                  <div className="mb-3 flex gap-1.5">
                    {(["Semua", "Berlangsung", "Selesai"] as const).map((name) => (
                      <button
                        key={name}
                        type="button"
                        onClick={() => setRfil(name)}
                        className={`min-h-[34px] cursor-pointer rounded-full border px-3 text-xs font-semibold ${
                          name === rfil
                            ? "border-[#0f6fd1] bg-[#0f6fd1] text-white"
                            : "border-[#cbd5e1] bg-white text-[#334155]"
                        }`}
                      >
                        {name}
                      </button>
                    ))}
                  </div>
                  <div className="overflow-x-auto">
                    <div className="min-w-[940px]">
                      <div className="grid grid-cols-[1.9fr_1.8fr_1.7fr_1.5fr_1fr_1.7fr_0.9fr] gap-3 rounded-lg bg-[#f1f5f9] px-3 py-2.5 text-[11px] font-bold text-[#475569]">
                        <div>MAHASISWA</div>
                        <div>PROGRAM</div>
                        <div>INSTANSI</div>
                        <div>PERIODE</div>
                        <div>STATUS</div>
                        <div>KONVERSI SKS</div>
                        <div>AKSI</div>
                      </div>
                      {rFiltered.map((r) => (
                        <div
                          key={r.id}
                          className={`grid grid-cols-[1.9fr_1.8fr_1.7fr_1.5fr_1fr_1.7fr_0.9fr] items-center gap-3 border-b border-[#eef2f7] p-3 text-xs ${
                            r.id === rsel ? "bg-[#eef6ff]" : ""
                          }`}
                        >
                          <div>
                            <div className="font-semibold text-[#0f172a]">{r.nama}</div>
                            <div className="text-[11px] text-[#5b6b7e]">{r.nim}</div>
                          </div>
                          <div>{r.program}</div>
                          <div>{r.org}</div>
                          <div>{r.periode}</div>
                          <div>
                            <span
                              className={`inline-block rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                                r.status === "Selesai"
                                  ? "bg-[#e3f4ea] text-[#17623c]"
                                  : "bg-[#e3f0fd] text-[#0b57a8]"
                              }`}
                            >
                              {r.status}
                            </span>
                          </div>
                          <div>{r.konversi}</div>
                          <div>
                            <button
                              type="button"
                              onClick={() => setRsel(r.id)}
                              className="min-h-[34px] cursor-pointer rounded-lg border border-[#cbd5e1] bg-white px-3 text-xs font-semibold text-[#334155]"
                            >
                              Detail
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  {rsel > 0 && (
                    <div className="mt-4 rounded-[10px] border border-[#cfe0f5] bg-[#f5f9ff] p-4">
                      <div className="flex items-center justify-between">
                        <h3 className="m-0 text-sm font-bold text-[#0f172a]">
                          Detail Kegiatan: {rCur.nama}
                        </h3>
                        <button
                          type="button"
                          onClick={() => setRsel(0)}
                          className="min-h-[34px] cursor-pointer rounded-lg border border-[#cbd5e1] bg-white px-3 text-xs font-semibold"
                        >
                          Tutup
                        </button>
                      </div>
                      <p className="mt-2 text-xs text-[#334155]">
                        <strong>Mata kuliah terkonversi:</strong> {rCur.mk}
                      </p>
                    </div>
                  )}
                </section>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

function StatCard({
  bg,
  label,
  value,
  sub,
  children,
}: {
  bg: string;
  label: string;
  value: number;
  sub: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`flex flex-[1_1_200px] items-center gap-3.5 rounded-[10px] p-4 text-white ${bg}`}>
      <div className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-lg bg-white/20">
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          className="h-5 w-5 fill-none stroke-white"
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {children}
        </svg>
      </div>
      <div>
        <div className="text-xs font-medium">{label}</div>
        <div className="text-2xl font-bold leading-[1.2]">{value}</div>
        <div className="text-[11px]">{sub}</div>
      </div>
    </div>
  );
}

function SidebarBtn({
  label,
  stroke,
  active,
  badge,
  onClick,
  children,
}: {
  label: string;
  stroke: string;
  active: boolean;
  badge?: number;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`mt-0.5 flex w-full cursor-pointer items-center gap-[9px] rounded-md border-0 px-2.5 py-2 text-left text-xs transition hover:opacity-85 ${
        active
          ? "bg-[#e6f1fe] font-semibold text-[#0b5cb0]"
          : "bg-transparent text-[#334155]"
      }`}
    >
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="h-[15px] w-[15px] shrink-0 fill-none"
        style={{ stroke }}
        strokeWidth={1.9}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {children}
      </svg>
      <span className="flex-1">{label}</span>
      {badge !== undefined && (
        <span className="rounded-full bg-[#fde7e7] px-1.5 py-0.5 text-[10px] font-bold text-[#9b2323]">
          {badge}
        </span>
      )}
    </button>
  );
}