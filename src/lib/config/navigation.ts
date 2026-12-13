import type { UserRole } from '#lib/types/database.types';

export interface NavItem {
  label: string;
  href: string;
  icon: string;
  badge?: string;
  allowedRoles?: UserRole[];
  milestone: 1 | 2 | 3 | 4;
}

export interface AdminNavGroup {
  id: string;
  label: string;
  items: NavItem[];
}

export const SCHOOL_IDENTITY = {
  name: 'SDIT Insan Mulia Banyumas',
  shortName: 'SDIT Insan Mulia',
  portalLabel: 'Portal Sekolah & SPMB Daring',
  logoUrl: '/logo-sdit.png'
} as const;

export const PUBLIC_NAV_ITEMS: NavItem[] = [
  { label: 'Beranda', href: '/', icon: 'home', milestone: 1 },
  { label: 'Profil', href: '/profil', icon: 'building-2', milestone: 2 },
  { label: 'Guru & Staf', href: '/guru', icon: 'users', milestone: 2 },
  { label: 'Berita', href: '/berita', icon: 'newspaper', milestone: 2 },
  { label: 'Agenda', href: '/agendas', icon: 'calendar-days', milestone: 2 },
  { label: 'Unduhan', href: '/unduhan', icon: 'file-down', milestone: 2 },
  { label: 'Info SPMB', href: '/spmb', icon: 'graduation-cap', milestone: 2 }
];

// Single source of truth for the 10-item grouped Admin sidebar from Page 12 of DesignSystem.figcraft.
export const ADMIN_SIDEBAR_GROUPS: AdminNavGroup[] = [
  {
    id: 'utama',
    label: 'Utama & SPMB Daring',
    items: [
      {
        label: 'Ringkasan',
        href: '/admin',
        icon: 'layout-dashboard',
        allowedRoles: ['admin', 'editor', 'verifier'],
        milestone: 1
      },
      {
        label: 'Pendaftar SPMB',
        href: '/admin/spmb/pendaftar',
        icon: 'clipboard-check',
        badge: 'Antrean',
        allowedRoles: ['admin', 'verifier'],
        milestone: 3
      },
      {
        label: 'Tahun Ajaran & Kuota',
        href: '/admin/spmb/tahun-ajaran',
        icon: 'calendar-range',
        allowedRoles: ['admin'],
        milestone: 3
      }
    ]
  },
  {
    id: 'publikasi',
    label: 'Profil & Publikasi',
    items: [
      {
        label: 'Beranda & Profil Sekolah',
        href: '/admin/cms/profil',
        icon: 'building-2',
        allowedRoles: ['admin', 'editor'],
        milestone: 2
      },
      {
        label: 'Guru & Staf',
        href: '/admin/cms/guru',
        icon: 'users',
        allowedRoles: ['admin', 'editor'],
        milestone: 2
      },
      {
        label: 'Berita & Pengumuman',
        href: '/admin/cms/berita',
        icon: 'newspaper',
        allowedRoles: ['admin', 'editor'],
        milestone: 2
      },
      {
        label: 'Agenda Sekolah',
        href: '/admin/cms/agendas',
        icon: 'calendar-days',
        allowedRoles: ['admin', 'editor'],
        milestone: 2
      },
      {
        label: 'Prestasi & Ekskul',
        href: '/admin/cms/prestasi',
        icon: 'award',
        allowedRoles: ['admin', 'editor'],
        milestone: 2
      },
      {
        label: 'Galeri & Media Library',
        href: '/admin/cms/galeri',
        icon: 'images',
        allowedRoles: ['admin', 'editor'],
        milestone: 2
      },
      {
        label: 'Pusat Unduhan (PDF)',
        href: '/admin/cms/unduhan',
        icon: 'file-down',
        allowedRoles: ['admin', 'editor'],
        milestone: 2
      }
    ]
  },
  {
    id: 'sistem',
    label: 'Sistem (Admin)',
    items: [
      {
        label: 'Pengaturan & User',
        href: '/admin/settings',
        icon: 'settings',
        allowedRoles: ['admin'],
        milestone: 2
      }
    ]
  }
];

export function filterAdminNavByRole(role: UserRole): AdminNavGroup[] {
  return ADMIN_SIDEBAR_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => !item.allowedRoles || item.allowedRoles.includes(role))
  })).filter((group) => group.items.length > 0);
}
