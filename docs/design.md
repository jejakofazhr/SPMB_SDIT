# design.md — Portal Sekolah & SPMB (Emerald Academic)

Dokumen ini menjadi sumber kebenaran tunggal (*Single Source of Truth*) untuk tampilan antarmuka **Portal Profil Sekolah**, **Portal Pendaftar SPMB**, dan **Admin Dashboard** berbasis **SvelteKit (Svelte 5)**, **Tailwind CSS v4**, **shadcn-svelte**, dan **Lucide Icons**.

---

## 1. Prinsip Desain & Aturan Anti-Duplikasi

* **Clean & Border-First:** Gunakan latar bersih (`#FFFFFF` & `#F4F7F5`) dengan batas tipis (`border-border`), radius konsisten, dan tanpa *drop shadow* pada teks. Kontras teks putih di atas gambar wajib menggunakan lapisan *gradient scrim*.
* **Strict Visual Hierarchy:**
  * **Deep Emerald (`#047857`)** untuk aksi utama sistem, navigasi aktif, dan lencana agenda.
  * **Amber (`#F59E0B`)** dikhususkan untuk CTA konversi SPMB (*Daftar Sekarang*), lencana tingkat prestasi, dan *rating* bintang.
  * **Success (`#16A34A`)** wajib menggunakan gaya *soft badge* (`bg-green-50 text-green-700 border-green-200`) agar tidak tertukar dengan tombol primer.
* **Zero-Duplication Engineering Rules:**
  1. **Satu Registri Status:** Semua pemetaan label, warna, dan ikon untuk status Berita, Agenda, maupun SPMB wajib berasal dari `src/lib/config/status-registry.ts`.
  2. **Satu Komponen Form untuk Create & Edit:** Tidak boleh membuat dua file form terpisah; gunakan satu komponen dengan *prop* opsional `initialData`.
  3. **Satu Utilitas Format Global:** Seluruh pemformatan tanggal Indonesia, angka kuota, ukuran berkas, dan tautan WhatsApp dikelola di `src/lib/utils/format.ts`.
  4. **Extend, Don't Clone:** Varian tombol khusus (`cta`, `glass-outline`) ditambahkan langsung ke `button.svelte` milik `shadcn-svelte`, bukan dibuat file tombol baru.

---

## 2. Design Tokens (`src/app.css`)

```css
@import "tailwindcss";
@import "tw-animate-css";

:root {
  --radius: 0.75rem;

  /* Surfaces & Typography */
  --background: #ffffff;
  --foreground: #0f1d17;
  --card: #ffffff;
  --card-foreground: #0f1d17;
  --popover: #ffffff;
  --popover-foreground: #0f1d17;
  --muted: #f4f7f5;
  --muted-foreground: #52635b;

  /* Brand & Action (Emerald Academic + Amber CTA) */
  --primary: #047857;
  --primary-hover: #065f46;
  --primary-foreground: #ffffff;
  --secondary: #ecfdf5;
  --secondary-foreground: #065f46;
  --accent: #f59e0b;
  --accent-hover: #d97706;
  --accent-foreground: #022c22;

  /* Structural */
  --border: #dce5e0;
  --input: #c6d4cd;
  --ring: #059669;

  /* Semantic Status */
  --info: #0284c7;
  --info-foreground: #ffffff;
  --success: #16a34a;
  --success-foreground: #ffffff;
  --warning: #d97706;
  --warning-foreground: #ffffff;
  --destructive: #dc2626;
  --destructive-foreground: #ffffff;

  /* Brand Bands, Scrim & Footer */
  --brand-forest: #022c22;
  --brand-band-from: #065f46;
  --brand-band-to: #022c22;

  /* Sidebar Admin */
  --sidebar: #ffffff;
  --sidebar-foreground: #0f1d17;
  --sidebar-primary: #047857;
  --sidebar-primary-foreground: #ffffff;
  --sidebar-accent: #ecfdf5;
  --sidebar-accent-foreground: #065f46;
  --sidebar-border: #dce5e0;
}

@theme inline {
  --font-display: "Poppins", ui-sans-serif, system-ui, sans-serif;
  --font-sans: "Poppins", ui-sans-serif, system-ui, sans-serif;

  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card: var(--card);
  --color-card-foreground: var(--card-foreground);
  --color-popover: var(--popover);
  --color-popover-foreground: var(--popover-foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-secondary: var(--secondary);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-accent: var(--accent);
  --color-accent-foreground: var(--accent-foreground);
  --color-destructive: var(--destructive);
  --color-destructive-foreground: var(--destructive-foreground);
  --color-border: var(--border);
  --color-input: var(--input);
  --color-ring: var(--ring);
  --color-brand-forest: var(--brand-forest);

  --radius-sm: calc(var(--radius) - 4px);
  --radius-md: calc(var(--radius) - 2px);
  --radius-lg: var(--radius);
  --radius-xl: calc(var(--radius) + 4px);
}

@layer base {
  * {
    @apply border-border;
  }
  body {
    @apply bg-background text-foreground font-sans antialiased;
  }
  h1, h2, h3, h4 {
    @apply font-display tracking-tight;
  }
}

/* Utilitas Pita Gradasi & Scrim (Zero Text-Shadow) */
.bg-brand-band {
  background-image: linear-gradient(110deg, var(--brand-band-from) 0%, var(--brand-band-to) 100%);
}
.bg-hero-scrim {
  background-image: linear-gradient(180deg, rgba(2, 44, 34, 0.72) 0%, rgba(2, 44, 34, 0.52) 55%, rgba(2, 44, 34, 0.85) 100%);
}
.bg-card-scrim {
  background-image: linear-gradient(180deg, transparent 35%, rgba(2, 44, 34, 0.85) 100%);
}
```

---

## 3. Tipografi, Spasi & Ikonografi

### Skala Tipografi
Muat Poppins lokal melalui `@fontsource/poppins` di `src/routes/+layout.svelte` dengan bobot 400, 500, 600, 700 dan 800.

| Peran | Kelas Tailwind Standar | Penggunaan |
| :--- | :--- | :--- |
| **Display Hero** | `font-display text-3xl sm:text-5xl font-extrabold leading-[1.12] tracking-tight` | Judul utama *Hero Slider* |
| **Section Title** | `font-display text-2xl sm:text-3xl font-bold leading-tight tracking-tight` | Judul setiap *section* publik & judul halaman Admin |
| **Card Title** | `font-display text-base sm:text-lg font-semibold leading-snug` | Judul kartu berita, prestasi, program, dan widget |
| **Eyebrow** | `text-xs font-semibold uppercase tracking-[0.08em] text-primary` | Label kategori di atas judul *section* |
| **Stat Metric** | `font-display text-3xl sm:text-4xl font-extrabold tabular-nums` | Angka pita statistik & KPI Admin Dashboard |
| **Body** | `text-[15px] leading-relaxed text-muted-foreground` | Paragraf sambutan, deskripsi, isi artikel |
| **Meta / Caption** | `text-xs font-medium text-muted-foreground tabular-nums` | Tanggal terbit, kuota, ukuran file, *timestamp* |

### Grid, Spasi & Ikon (`@lucide/svelte`)
* **Container Publik:** `mx-auto max-w-7xl px-4 sm:px-6 lg:px-8` dengan jarak vertikal antar *section* `py-16 lg:py-20`.
* **Container Wizard SPMB:** `mx-auto max-w-4xl px-4 py-10`.
* **Admin Shell:** *Sidebar* `w-64` (dapat diciutkan ke `w-16`), *Topbar* `h-16`, kanvas konten `bg-muted p-6`.
* **Standar Lucide:** Gunakan `strokeWidth={1.75}`; ukuran `size-4` (tombol/badge), `size-5` (sidebar/navbar), `size-6` (kotak ikon pastel `size-12 rounded-xl`).
* **Palet Pastel Ikon (Program Unggulan & Ekskul):**
  * `emerald`: `bg-emerald-50 text-emerald-700 border-emerald-100`
  * `amber`: `bg-amber-50 text-amber-600 border-amber-100`
  * `teal`: `bg-teal-50 text-teal-600 border-teal-100`
  * `sky`: `bg-sky-50 text-sky-600 border-sky-100`

---

## 4. Registri Pusat & Utilitas Murni

### A. Status Registry (`src/lib/config/status-registry.ts`)
```ts
export type SystemStatus =
  | 'draft'
  | 'published'
  | 'archived'
  | 'upcoming'
  | 'ongoing'
  | 'completed'
  | 'submitted'
  | 'pending_verification'
  | 'revision_needed'
  | 'verified'
  | 'accepted'
  | 'rejected';

export interface StatusMeta {
  label: string;
  badgeClass: string;
  dotClass: string;
}

export const STATUS_REGISTRY: Record<SystemStatus, StatusMeta> = {
  draft: {
    label: 'Draf',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    dotClass: 'bg-slate-400'
  },
  published: {
    label: 'Dipublikasikan',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dotClass: 'bg-emerald-500'
  },
  archived: {
    label: 'Diarsipkan',
    badgeClass: 'bg-zinc-100 text-zinc-600 border-zinc-200',
    dotClass: 'bg-zinc-400'
  },
  upcoming: {
    label: 'Akan Datang',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
    dotClass: 'bg-sky-500'
  },
  ongoing: {
    label: 'Berlangsung',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    dotClass: 'bg-amber-500'
  },
  completed: {
    label: 'Selesai',
    badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
    dotClass: 'bg-slate-400'
  },
  submitted: {
    label: 'Terkirim',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
    dotClass: 'bg-sky-500'
  },
  pending_verification: {
    label: 'Menunggu Verifikasi',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
    dotClass: 'bg-sky-500'
  },
  revision_needed: {
    label: 'Perlu Revisi',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    dotClass: 'bg-amber-500'
  },
  verified: {
    label: 'Terverifikasi',
    badgeClass: 'bg-teal-50 text-teal-700 border-teal-200',
    dotClass: 'bg-teal-500'
  },
  accepted: {
    label: 'Diterima',
    badgeClass: 'bg-green-50 text-green-700 border-green-200',
    dotClass: 'bg-green-600'
  },
  rejected: {
    label: 'Ditolak',
    badgeClass: 'bg-red-50 text-red-700 border-red-200',
    dotClass: 'bg-red-500'
  }
};
```

### B. Utilitas Format Tunggal (`src/lib/utils/format.ts`)
```ts
const idDateFormatter = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'long',
  year: 'numeric'
});

const idNumberFormatter = new Intl.NumberFormat('id-ID');

export function formatDateID(date: Date | string): string {
  return idDateFormatter.format(new Date(date));
}

export function formatAgendaBadge(date: Date | string): { day: string; month: string } {
  const d = new Date(date);
  return {
    day: String(d.getDate()).padStart(2, '0'),
    month: d.toLocaleDateString('id-ID', { month: 'short' }).toUpperCase()
  };
}

export function formatNumberID(value: number): string {
  return idNumberFormatter.format(value);
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const normalized = phone.replace(/\D/g, '').replace(/^0/, '62');
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}
```

---

## 5. Arsitektur Komponen (3-Layer)

```text
src/lib/components/
├── ui/                 # Layer 1: shadcn-svelte primitives
├── shared/             # Layer 2: Komponen reusable lintas Publik, SPMB, & Admin
│   ├── SectionHeader.svelte
│   ├── SmartImage.svelte
│   ├── StatusBadge.svelte
│   ├── StatCard.svelte
│   ├── DataTable.svelte
│   ├── MediaUploader.svelte
│   ├── ConfirmDialog.svelte
│   └── EmptyState.svelte
└── modules/            # Layer 3: Komponen spesifik domain
    ├── public/         # Navbar, Footer, HeroSlider, AgendaWidget, WhatsAppFab
    ├── spmb/           # RegistrationWizard, StatusStepper, DocumentChecklist
    └── admin/          # AdminShell, CommandPalette, SplitDocumentVerifier, LivePreviewPane
```

### Ekstensi Varian `Button` (`src/lib/components/ui/button/button.svelte`)
Tambahkan dua varian ke `buttonVariants` bawaan `shadcn-svelte`:
```ts
cta: 'bg-accent text-accent-foreground font-semibold hover:bg-[var(--accent-hover)] shadow-xs',
'glass-outline': 'border border-white/40 bg-white/10 text-white backdrop-blur-sm hover:bg-white/20'
```

### Kontrak Komponen Layer 2 (`shared/`)

| Komponen | Kontrak Props Utama | Dipakai Bersama Oleh |
| :--- | :--- | :--- |
| **`SectionHeader.svelte`** | `eyebrow`, `title`, `subtitle`, `align`, `actionLabel`, `actionHref` | Seluruh *section* Beranda & halaman daftar publik |
| **`SmartImage.svelte`** | `src`, `alt`, `aspectClass`, `class` (dilengkapi *skeleton* & *branded fallback*) | Kartu Berita, Prestasi, Galeri, Sambutan, Media Library |
| **`StatusBadge.svelte`** | `status: SystemStatus`, `showDot` | Status Berita, Agenda, Pendaftar SPMB, dan Dokumen |
| **`StatCard.svelte`** | `label`, `value`, `icon`, `trend`, `progress`, `variant` (`surface` \| `band`) | Pita Statistik Beranda & KPI Admin Dashboard |
| **`DataTable.svelte`** | `columns`, `rows`, `searchKey`, `filters`, `pagination`, `bulkActions`, `rowSnippet` | Seluruh tabel CRUD CMS dan Tabel Pendaftar SPMB |
| **`MediaUploader.svelte`** | `accept`, `maxSizeMB`, `multiple`, `visibility` (`public` \| `private`), `value`, `onUpload` | Upload foto/album CMS Admin & upload berkas SPMB |
| **`ConfirmDialog.svelte`** | `open`, `title`, `description`, `confirmLabel`, `variant`, `onConfirm` | Hapus konten, publikasi, dan keputusan verifikasi SPMB |

---

## 6. Ritme Visual & Checklist Setup

### Ritme Latar Beranda Publik
1. Hero Slider (`bg-hero-scrim`)
2. Sambutan Kepala Sekolah (`bg-background`)
3. Berita Terbaru & Agenda Sekolah (`bg-muted`)
4. Program Unggulan (`bg-background`)
5. Pita Statistik Sekolah (`bg-brand-band`)
6. Prestasi Membanggakan (`bg-background`)
7. Ekstrakurikuler (`bg-muted`)
8. Media Galeri dengan Tab Foto | Video (`bg-background`)
9. Banner CTA Penutup SPMB (`bg-brand-band`)
10. Testimoni (`bg-muted`)
11. Footer (`bg-brand-forest`) + Floating WhatsApp Button (`bg-[#25D366] ring-2 ring-white`)

### Checklist Setup Awal SvelteKit
1. Inisialisasi proyek SvelteKit (TypeScript + Tailwind CSS v4) dan jalankan `npx shadcn-svelte@latest init`.
2. Pasang komponen primitif Layer 1:
   ```bash
   npx shadcn-svelte@latest add button card badge input label textarea select dialog sheet tabs table dropdown-menu skeleton separator sonner command
   ```
3. Pasang ikon: `npm install @lucide/svelte`.
4. Implementasikan `src/app.css`, `src/lib/config/status-registry.ts`, dan `src/lib/utils/format.ts`.
5. Bangun halaman pratinjau internal `/design-system` (aktif hanya saat `dev`) untuk memverifikasi seluruh komponen Layer 1 & Layer 2 sebelum membangun halaman produksi.