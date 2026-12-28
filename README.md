[![Engineered By](https://img.shields.io/badge/Engineered%20By-Dwi%20Suryo%20Nugroho-1E3A5F?style=for-the-badge&logo=github&logoColor=white)](https://github.com/dwisuryon123-hub)

# Sistem Manajemen Operasional & Keuangan Kost

![HTML5](https://img.shields.io/badge/HTML5-Semantic%20UI-2B6CB0?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-Responsive%20Layout-0F766E?style=for-the-badge)
![JavaScript](https://img.shields.io/badge/JavaScript-Modular%20Logic-1E293B?style=for-the-badge&logo=javascript&logoColor=white)
[![Vercel](https://img.shields.io/badge/Vercel-Live%20Demo-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://kost-management-system-phi.vercel.app)
![Source Code](https://img.shields.io/badge/Source%20Code-Private%20Repo-B91C1C?style=for-the-badge)

> **System Architecture & Frontend Engineering by Dwi Suryo Nugroho**  
> *Room Occupancy Tracking, Lease Lifecycle Management, Billing Automation, & Payment Verification*

---

## Ringkasan Sistem

**Sistem Manajemen Operasional & Keuangan Kost** adalah aplikasi web pengelolaan properti kost berbasis arsitektur modular (**Frontend–Backend Separation**) untuk memusatkan administrasi hunian, pencatatan penghuni, penagihan berkala, verifikasi pembayaran, dan pelaporan keuangan dalam satu antarmuka terpadu.

Antarmuka sistem dirancang responsif menggunakan **HTML5**, **CSS3**, dan **JavaScript** modular agar operasional harian dapat dipantau secara terstruktur dan efisien. Versi **prototipe interaktif** telah dipublikasikan melalui **Vercel** dalam mode *frontend* statis, sementara kode sumber inti, layanan *backend*, dan basis data tetap terisolasi di lingkungan privat.

🔗 **Live Demo:** [https://kost-management-system-phi.vercel.app](https://kost-management-system-phi.vercel.app)

---

## Kapabilitas Utama

- **Dashboard & Occupancy Monitoring (`dashboard`):** Ringkasan operasional terpusat untuk memantau keterisian kamar, kondisi penghuni aktif, dan gambaran umum transaksi kost.
- **Room, Tenant & Lease Lifecycle Management:** Pengelolaan data hunian secara menyeluruh yang terbagi dalam tiga komponen utama:
  - **Data Kamar & Penghuni (`data-kamar`, `data-penghuni`, `penghuni`):** Pengelolaan inventaris unit kamar, profil penyewa, dan status keterisian.
  - **Manajemen Masa Sewa (`masa-sewa`):** Pemantauan periode kontrak aktif dan jatuh tempo sewa penghuni.
  - **Pencatatan Masuk / Keluar (`masuk-keluar`):** Administrasi alur *check-in* dan *check-out* penghuni secara terstruktur.
- **Billing & Dual-Channel Payment Verification:** Pengendalian siklus tagihan dan validasi arus kas masuk melalui beberapa modul:
  - **Pembuatan Tagihan (`buat-tagihan`):** Penerbitan tagihan sewa berkala untuk setiap penghuni aktif.
  - **Konfirmasi Transfer & Pembayaran Tunai (`konfirmasi-transfer`, `pembayaran-tunai`):** Verifikasi transaksi pembayaran lintas metode secara tercatat.
  - **Tunggakan & Riwayat (`tunggakan-riwayat`):** Pelacakan keterlambatan pembayaran beserta rekam jejak transaksi sebelumnya.
- **Integrated Reporting Suite:** Penyusunan rekapitulasi operasional dan finansial melalui empat modul laporan terpisah (`laporan-penyewa`, `laporan-pembayaran`, `laporan-tunggakan`, dan `laporan-keuangan`).
- **Security-First Showcase Isolation:** Pemisahan penuh antara antarmuka demo publik pada Vercel dan repositori kode inti privat guna memastikan file `API` dan `database` tidak terekspos ke publik.

---

## Arsitektur Modular

```text
kost-management-system/
├── index.html          # Entry point utama & navigasi awal prototipe web
├── css/
│   └── style.css       # Design system terpusat, layout responsif, & komponen UI
├── js/
│   ├── layout.js       # Kerangka navigasi & konsistensi antarmuka lintas halaman
│   ├── data.js         # Layer manajemen data & state aplikasi (frontend)
│   └── *.js            # Logika interaktif modular per fitur (14 modul halaman)
├── pages/
│   └── *.html          # Antarmuka fungsional (dashboard, hunian, tagihan, & 4 laporan)
├── [Private] api/      # Endpoint layanan backend (tidak dipublikasikan di repo showcase)
├── [Private] database/ # Skema & data operasional kost (terisolasi dari demo publik)
└── README.md           # Dokumentasi teknis & etalase sistem
```

---

## Akses Prototipe & Status Repositori

Repositori ini difungsikan khusus sebagai **dokumentasi teknis dan etalase portofolio** tanpa menyertakan *source code*. Seluruh interaksi antarmuka dapat diuji langsung melalui tautan demo di bawah ini:

- **Prototipe Publik (Vercel):** [https://kost-management-system-phi.vercel.app](https://kost-management-system-phi.vercel.app)
- **Status Kode Sumber:** `Private` (komponen `frontend`, `API`, dan `database` dikelola terpisah)
