import type { UserRole } from '#lib/types/database.types';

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
    badgeClass: 'bg-zinc-100 text-zinc-700 border-zinc-200',
    dotClass: 'bg-zinc-400'
  },
  upcoming: {
    label: 'Akan Datang',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
    dotClass: 'bg-sky-500'
  },
  ongoing: {
    label: 'Berlangsung',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    dotClass: 'bg-amber-500'
  },
  completed: {
    label: 'Selesai',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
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
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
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

export interface RoleMeta {
  label: string;
  description: string;
  homePath: string;
  badgeClass: string;
}

export const ROLE_REGISTRY: Record<UserRole, RoleMeta> = {
  student: {
    label: 'Calon Siswa / Orang Tua',
    description: 'Pendaftaran SPMB, unggah berkas, pelacakan status, dan unduh kartu PDF.',
    homePath: '/portal',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200'
  },
  editor: {
    label: 'Editor Konten',
    description: 'Pengelolaan profil sekolah, guru & staf, berita, agenda, galeri, dan unduhan.',
    homePath: '/admin',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200'
  },
  verifier: {
    label: 'Verifikator SPMB',
    description: 'Verifikasi dokumen pendaftar SPMB, revisi berkas, dan ekspor data.',
    homePath: '/admin',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200'
  },
  admin: {
    label: 'Admin',
    description: 'Akses penuh seluruh modul CMS, SPMB, tahun ajaran, pengaturan, dan pengguna.',
    homePath: '/admin',
    badgeClass: 'bg-[#0a362c] text-white border-[#0a362c]'
  }
};

export function getStatusMeta(status: SystemStatus): StatusMeta {
  return STATUS_REGISTRY[status];
}

export function getRoleHomePath(role: UserRole | null | undefined): string {
  if (!role) return '/portal';
  return ROLE_REGISTRY[role]?.homePath ?? '/portal';
}
