import { useAuth } from "../auth";

const GUIDES = [
  {
    title: "Dashboard",
    access: "Semua peran",
    roles: ["admin", "teacher", "student"],
    steps: [
      "Lihat ringkasan angka: tugas, pengguna/kelas, atau catatan kehadiran Anda.",
      "Buka daftar deadline terdekat; klik item untuk masuk ke detail tugas.",
      "Tombol \"Lihat tugas\" / \"Tugas saya\" membuka halaman Tugas.",
    ],
  },
  {
    title: "Materi",
    access: "Semua peran",
    roles: ["admin", "teacher", "student"],
    steps: [
      "Guru/admin: pilih pengajaran, isi judul & deskripsi, tempel link atau unggah file (maks 20 MB), lalu klik Simpan materi.",
      "Siswa: klik Buka untuk melihat file/link materi kelasnya.",
      "Gunakan pencarian, filter kelas/mapel, atau klik tanggal di kalender kanan untuk memfilter materi hari itu.",
    ],
  },
  {
    title: "Tugas",
    access: "Semua peran",
    roles: ["admin", "teacher", "student"],
    steps: [
      "Guru/admin: pilih pengajaran, isi judul, deskripsi, tipe File/Tes, deadline, lalu klik Simpan tugas.",
      "Siswa: klik Detail untuk mengumpulkan tugas sebelum deadline.",
      "Filter tabel dengan pencarian/kelas/mapel, atau klik tanggal deadline pada kalender kanan.",
    ],
  },
  {
    title: "Detail Tugas",
    access: "Semua peran",
    roles: ["admin", "teacher", "student"],
    steps: [
      "Guru/admin: tambah/hapus soal tes, nilai jawaban esai per soal, isi nilai akhir & komentar, lalu Simpan.",
      "Guru/admin: cari nama siswa di daftar pengumpulan sebelum menilai.",
      "Siswa: isi jawaban atau unggah file lalu Kumpulkan; pilihan ganda dinilai otomatis. Satu tugas hanya bisa dikumpulkan sekali.",
    ],
  },
  {
    title: "Kehadiran (Siswa)",
    access: "Siswa",
    roles: ["student"],
    steps: [
      "Pindah bulan dengan tombol ‹ › pada kalender kehadiran.",
      "Klik tanggal untuk melihat riwayat hari itu; tombol Semua tanggal untuk mereset.",
      "Cari mapel/catatan atau filter status Hadir/Terlambat/Izin/Alpa.",
    ],
  },
  {
    title: "Nilai (Siswa)",
    access: "Siswa",
    roles: ["student"],
    steps: [
      "Lihat rata-rata serta jumlah tugas yang sudah/belum dinilai.",
      "Cari tugas/mapel atau filter Sudah dinilai / Belum dinilai.",
      "Klik Detail untuk melihat jawaban dan komentar guru.",
    ],
  },
  {
    title: "Absensi",
    access: "Guru & Admin",
    roles: ["admin", "teacher"],
    steps: [
      "Pilih pengajaran dan tanggal, atau klik tanggal di kalender absensi.",
      "Isi status tiap siswa (Hadir/Terlambat/Izin/Alpa) dan catatan.",
      "Klik Simpan absensi; absensi tanggal yang sama bisa diubah lagi.",
    ],
  },
  {
    title: "Jurnal",
    access: "Guru & Admin",
    roles: ["admin", "teacher"],
    steps: [
      "Pilih pengajaran lalu isi tanggal, topik, kegiatan, dan catatan.",
      "Klik Simpan jurnal; cari berdasarkan topik/kegiatan dan hapus per baris bila perlu.",
    ],
  },
  {
    title: "Administrasi Pembelajaran",
    access: "Guru & Admin (verifikasi: Kurikulum/Admin)",
    roles: ["admin", "teacher"],
    steps: [
      "Guru: pilih pengajaran, isi judul & jenis dokumen (RPP/Modul Ajar/Silabus), tempel link atau unggah file (maks 20 MB), lalu Simpan dokumen.",
      "Kurikulum/admin: klik Ubah untuk mengubah status verifikasi (Draft/Diajukan/Disetujui/Ditolak).",
      "Filter dengan pencarian, pengajaran, jenis dokumen, atau status.",
    ],
  },
  {
    title: "Jadwal Pelajaran",
    access: "Kurikulum & Admin",
    roles: ["admin", "teacher"],
    positions: ["kurikulum"],
    steps: [
      "Pilih pengajaran, hari, jam mulai/selesai, dan ruang, lalu klik Simpan jadwal.",
      "Sistem menolak jadwal yang bentrok untuk guru atau kelas yang sama pada hari dan jam beririsan.",
      "Gunakan Ubah/Hapus pada baris; filter berdasarkan kelas, hari, atau cari mapel/guru/ruang.",
    ],
  },
  {
    title: "Monitoring KBM",
    access: "Kurikulum & Admin",
    roles: ["admin", "teacher"],
    positions: ["kurikulum"],
    steps: [
      "Tab Ringkasan KBM: lihat angka pertemuan, absensi, jurnal, dokumen, materi, dan tugas per guru/kelas.",
      "Tab Materi: lihat daftar materi per kelas/mapel yang dibagikan guru.",
      "Filter dengan pilihan kelas/mapel dan kotak pencarian.",
    ],
  },
  {
    title: "Ringkasan Sekolah",
    access: "Kepala Sekolah & Admin",
    roles: ["admin", "kepala_sekolah"],
    steps: [
      "Lihat ringkasan KBM & administrasi: guru, siswa, pengajaran, materi, tugas, pengumpulan, absensi KBM, dan jurnal.",
      "Lihat ringkasan kesiswaan, sarpras, dan approval: pelanggaran terbuka/selesai, total barang, barang rusak, approval menunggu, pengajuan diajukan.",
      "Tabel status approval/pengadaan/inventaris dan daftar aktivitas terbaru dari audit log tampil di bawahnya.",
    ],
  },
  {
    title: "Approval",
    access: "Approver, Kepala Sekolah, Pengaju & Admin",
    roles: ["admin", "teacher", "kepala_sekolah"],
    positions: [
      "wali_kelas",
      "bp_bk",
      "kesiswaan",
      "kurikulum",
      "sarpras",
      "kepala_program",
      "kepala_sekolah",
    ],
    steps: [
      "Buat pengajuan sesuai jabatan: kegiatan kelas (wali kelas), penanganan pelanggaran (BP/BK), atau laporan program (wakil kepala sekolah/kurikulum/kesiswaan/sarpras/BP-BK/kepala program).",
      "Dokumen pembelajaran dan pengadaan barang otomatis membuat pengajuan approval saat diajukan.",
      "Klik Detail untuk melihat tahap approval; approver melihat tombol Setujui/Tolak dengan catatan (catatan wajib saat menolak).",
      "Tahap berjalan berurutan: Kurikulum → Kepala sekolah untuk dokumen; Kesiswaan → Kepala sekolah untuk kegiatan; Kepala sekolah untuk pengadaan/pelanggaran/laporan program.",
      "Semua pengajuan milik Anda dan pengajuan yang menjadi kewenangan jabatan Anda tampil di daftar; gunakan filter status dan jenis.",
    ],
  },
  {
    title: "Audit Log",
    access: "Admin",
    roles: ["admin"],
    steps: [
      "Lihat riwayat aksi penting: buat, ubah, hapus, setujui, tolak beserta pengguna, entitas, dan detailnya.",
      "Cari berdasarkan pengguna/entitas/judul atau filter aksi.",
    ],
  },
  {
    title: "Inventaris",
    access: "Sarpras & Admin",
    roles: ["admin", "teacher"],
    positions: ["sarpras"],
    steps: [
      "Isi kode unik, nama, kategori, lokasi (Sekolah/Kelas + pilih kelas bila lokasi kelas), jumlah, kondisi, tanggal perolehan, dan catatan lalu Simpan barang.",
      "Ringkasan di atas menampilkan total barang, kondisi (Baik/Rusak ringan/Rusak berat), dan jumlah per lokasi.",
      "Filter tabel dengan pencarian, lokasi, kondisi, atau kelas; Ubah/Hapus per baris.",
    ],
  },
  {
    title: "Pengadaan & Pengajuan",
    access: "Sarpras & Admin",
    roles: ["admin", "teacher"],
    positions: ["sarpras"],
    steps: [
      "Isi judul, deskripsi, estimasi biaya (Rp), dan status Draft/Diajukan lalu Simpan pengajuan.",
      "Klik Ubah untuk mengubah isi pengajuan; klik Ajukan pada baris Draft untuk mengubah status menjadi Diajukan siap di-approve kepala sekolah.",
      "Status Disetujui/Ditolak hanya bisa muncul lewat alur approval (Fase 7).",
    ],
  },
  {
    title: "Absensi Kelas",
    access: "Wali Kelas & Admin",
    roles: ["admin", "teacher"],
    positions: ["wali_kelas"],
    steps: [
      "Pilih kelas (otomatis untuk wali kelas), lalu pilih tanggal atau klik kalender.",
      "Isi status harian dan catatan siswa, lalu klik Simpan absensi kelas.",
      "Absensi ini terpisah dari absensi mata pelajaran.",
    ],
  },
  {
    title: "Pelanggaran",
    access: "BP/BK & Admin",
    roles: ["admin", "teacher"],
    positions: ["bp_bk"],
    steps: [
      "Pilih siswa, tanggal, kategori, poin, dan deskripsi, lalu klik Laporkan.",
      "BP/BK atau admin: klik Ubah untuk mengubah status/tindakan/tindak lanjut, atau Hapus catatan.",
      "Filter tabel berdasarkan siswa/kategori, status, dan kelas.",
    ],
  },
  {
    title: "Monitoring",
    access: "Wali Kelas, BP/BK, Kesiswaan & Admin",
    roles: ["admin", "teacher"],
    positions: ["wali_kelas", "bp_bk", "kesiswaan"],
    steps: [
      "Tab Absensi Kelas: pilih kelas untuk melihat rekap kehadiran harian per siswa.",
      "Tab Ringkasan Siswa: pilih kelas atau semua kelas untuk melihat kehadiran dan pelanggaran.",
      "Gunakan pencarian nama/NISN di atas tabel.",
    ],
  },
  {
    title: "Laporan",
    access: "Guru & Admin",
    roles: ["admin", "teacher"],
    steps: [
      "Pilih tab Rekap Nilai, Rekap Kehadiran, atau Laporan Jurnal.",
      "Pilih filter (kelas wajib untuk rekap nilai/kehadiran; mapel/pengajaran/periode opsional).",
      "Klik Export CSV atau Export XLSX untuk mengunduh rekap.",
    ],
  },
  {
    title: "Pengawasan",
    access: "Semua peran",
    roles: ["admin", "teacher", "student", "kepala_sekolah"],
    steps: [
      "Pilih target (guru hanya bisa menarget siswa; kepala sekolah dapat menarget guru/staf), tanggal, judul, temuan, dan tindak lanjut, lalu Simpan pengawasan.",
      "Pengawas/admin dapat mengubah status (Diajukan/Tindak lanjut/Selesai) dan menghapus catatan.",
      "Target hanya bisa melihat catatan; filter dengan pencarian atau status.",
    ],
  },
  {
    title: "Pengajaran",
    access: "Admin",
    roles: ["admin"],
    steps: [
      "Pilih guru, mata pelajaran, dan kelas, lalu klik Simpan pengajaran.",
      "Gunakan Ubah/Hapus pada baris; filter mapel, kelas, atau cari nama guru.",
    ],
  },
  {
    title: "Tahun Ajaran",
    access: "Admin",
    roles: ["admin"],
    steps: [
      "Buat periode dengan nama dan tanggal mulai/selesai.",
      "Centang Jadikan aktif bila perlu; mengaktifkan satu periode otomatis menonaktifkan lainnya.",
      "Periode aktif otomatis dipakai pada tugas, absensi, jurnal, pelanggaran, dan pengawasan.",
    ],
  },
  {
    title: "Jabatan",
    access: "Admin & Kepala Sekolah",
    roles: ["admin", "kepala_sekolah"],
    steps: [
      "Admin atau kepala sekolah memilih guru, jabatan, dan tahun ajaran lalu Simpan jabatan.",
      "Jabatan yang tersedia: Guru Mapel, Wali Kelas, Wakasek BP/BK, Wakasek Kesiswaan, Wakasek Sarpras, Wakasek Kurikulum, dan Kepala Program.",
      "Jabatan hanya dapat diberikan kepada akun guru; satu guru boleh merangkap beberapa jabatan.",
      "Wali kelas wajib memilih kelas; satu kelas hanya punya satu wali kelas per periode.",
      "Jabatan aktif membuka menu terkait (Absensi Kelas, Monitoring, Monitoring KBM, Inventaris, Pengadaan, Approval) di sidebar guru.",
    ],
  },
  {
    title: "Kelas & Mapel",
    access: "Admin",
    roles: ["admin"],
    steps: [
      "Tambahkan kelas atau mapel melalui form di panel masing-masing.",
      "Klik Ubah untuk mengedit nama inline atau Hapus untuk menghapus data.",
      "Gunakan kotak pencarian di atas setiap daftar.",
    ],
  },
  {
    title: "Pengguna",
    access: "Admin",
    roles: ["admin"],
    steps: [
      "Tambah akun dengan memilih peran (Siswa/Guru/Administrator/Kepala Sekolah); siswa wajib memilih kelas.",
      "Cari nama/email atau filter peran dan kelas.",
      "Klik Hapus untuk menghapus akun beserta profil terkaitnya.",
    ],
  },
];

const GENERAL_TIPS = [
  "Peran pengguna: Administrator, Kepala Sekolah, Guru, dan Siswa. Kepala Sekolah punya akses tersendiri (Ringkasan Sekolah, Approval, Jabatan, Pengawasan), berbeda dari guru.",
  "Guru dapat merangkap jabatan: Guru Mapel, Wali Kelas, Wakasek BP/BK, Wakasek Kesiswaan, Wakasek Sarpras, Wakasek Kurikulum, dan Kepala Program. Menu guru menyesuaikan jabatan aktif: grup Wali Kelas hanya muncul untuk wali kelas, grup Wakasek hanya muncul untuk wakasek bidang, dan grup Persetujuan (Approval) untuk jabatan yang berwenang.",
  "Masuk dengan email dan password; ikon mata di kolom password menampilkan/menyembunyikan password.",
  "Tombol ikon bulan/matahari di kanan atas mengganti mode terang/gelap.",
  "Setiap tabel punya filter: kotak cari dan dropdown (kelas, mapel, status); jumlah data mengikuti hasil filter.",
  "Kalender di sisi kanan: klik tanggal untuk memilih/memfilter, tombol ‹ › pindah bulan, dan tombol Semua tanggal untuk mereset.",
  "Tombol Keluar di kanan atas mengakhiri sesi.",
  "Menu sidebar dikelompokkan per tugas/jabatan (Pembelajaran, Wali Kelas, Wakasek, Kepala Sekolah, Persetujuan, Laporan & Pembinaan, Administrasi Sistem) sebagai dropdown; grup hanya muncul sesuai role/jabatan, klik judul grup untuk buka/tutup, grup halaman aktif terbuka otomatis.",
  "Lonceng di topbar menampilkan notifikasi (badge merah untuk yang belum dibaca); klik item untuk membuka halaman terkait, atau Tandai semua dibaca.",
];

const WORKFLOW = [
  "Admin menyiapkan Tahun Ajaran aktif → Kelas & Mapel → Pengguna → Pengajaran → Jabatan.",
  "Guru membuat Materi dan Tugas; siswa mengumpulkan di Detail Tugas; guru menilai.",
  "Guru mengisi Absensi dan Jurnal; wali kelas mengisi Absensi Kelas; pelanggaran dicatat guru/BP/BK; wali kelas/BP/BK/kesiswaan memantau Monitoring.",
  "Rekap dan unduh data lewat Laporan; catatan pembinaan lewat Pengawasan.",
];

export default function Guide() {
  const { user } = useAuth();

  const available = (guide) => {
    if (!guide.roles.includes(user.role)) return false;
    if (!guide.positions) return true;
    if (user.role === "admin") return true;

    return guide.positions.some((position) =>
      user.positions?.includes(position),
    );
  };

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h2>Panduan Penggunaan</h2>
          <p className="muted">
            Langkah singkat untuk setiap menu; menu yang tersedia untuk peran
            Anda ditandai garis biru di kiri.
          </p>
        </div>
      </div>

      <section className="panel">
        <h3 className="panel-title">Tampilan umum</h3>
        <ul className="guide-steps">
          {GENERAL_TIPS.map((tip) => (
            <li key={tip}>{tip}</li>
          ))}
        </ul>
      </section>

      <section className="stack">
        <div className="panel-head">
          <h3>Panduan per menu</h3>
          <span className="badge">{GUIDES.length} menu</span>
        </div>

        {GUIDES.map((guide) => {
          const isAvailable = available(guide);

          return (
            <details
              key={guide.title}
              className={`guide-item${isAvailable ? " available" : ""}`}
              open={isAvailable && guide.title === "Dashboard"}
            >
              <summary className="guide-summary">
                <span className="guide-title">
                  <strong>{guide.title}</strong>
                  <span className="badge">{guide.access}</span>
                </span>
                <span className="guide-chevron" aria-hidden="true">
                  ›
                </span>
              </summary>

              <div className="guide-body">
                <ul className="guide-steps">
                  {guide.steps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ul>

                {!isAvailable && (
                  <p className="muted">
                    Menu ini tidak muncul untuk peran/jabatan Anda saat ini.
                  </p>
                )}
              </div>
            </details>
          );
        })}
      </section>

      <section className="panel">
        <h3 className="panel-title">Alur kerja singkat</h3>
        <ol className="guide-steps">
          {WORKFLOW.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </section>
    </div>
  );
}
