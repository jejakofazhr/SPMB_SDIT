<script lang="ts">
  import {
    CheckCircle2,
    Database,
    LayoutGrid,
    Lock,
    Menu,
    ShieldCheck,
    X
  } from '@lucide/svelte';
  import { Alert } from '#lib/components/ui/alert';
  import { Badge } from '#lib/components/ui/badge';
  import { Button } from '#lib/components/ui/button';
  import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card';
  import { SectionHeader } from '#lib/components/shared';
  import { SCHOOL_IDENTITY } from '#lib/config/navigation';
  import { ROLE_REGISTRY } from '#lib/config/status-registry';
  import type { UserRole } from '#lib/types/database.types';
  import type { PageData } from './$types';

  interface Props {
    data: PageData;
  }

  let { data }: Props = $props();
  let mobileMenuOpen = $state(false);

  const roles: UserRole[] = ['student', 'editor', 'verifier', 'admin'];

  const milestoneChecklist = [
    'SvelteKit (Svelte 5) + TypeScript + Tailwind CSS v4 + Adapter Vercel',
    'Token Emerald Academic, font Poppins, dan komponen Layer 1 + Layer 2',
    'Migrasi SQL Supabase 18 tabel (termasuk staff_members & public_downloads) + RLS',
    'Autentikasi SSR @supabase/ssr (Login, Register, Lupa Sandi, PKCE Callback)',
    'Route Guard RBAC 4 peran (student, editor, verifier, admin tanpa super_admin)'
  ];

  function handleWindowKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape' && mobileMenuOpen) {
      mobileMenuOpen = false;
    }
  }
</script>

<svelte:window onkeydown={handleWindowKeydown} />

<svelte:head>
  <title>{SCHOOL_IDENTITY.name} | Portal Fondasi Milestone 1</title>
  <meta
    name="description"
    content="Fondasi Portal Profil Sekolah dan Sistem Penerimaan Murid Baru (SPMB) SDIT Insan Mulia Banyumas."
  />
</svelte:head>

<div class="flex min-h-screen flex-col bg-muted">
  <header class="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur-xs">
    <div class="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
      <a href="/" class="inline-flex items-center gap-3 rounded-lg">
        <span
          class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-xs font-bold text-white"
        >
          [LOGO]
        </span>
        <div class="min-w-0">
          <p class="truncate font-display text-sm font-bold leading-tight text-foreground">
            {SCHOOL_IDENTITY.name}
          </p>
          <p class="truncate text-xs text-muted-foreground">{SCHOOL_IDENTITY.portalLabel}</p>
        </div>
      </a>

      <nav aria-label="Navigasi utama" class="hidden items-center gap-1 md:flex">
        <a
          href="/"
          aria-current="page"
          class="inline-flex min-h-10 items-center rounded-lg bg-secondary px-3.5 text-sm font-semibold text-secondary-foreground"
        >
          Beranda
        </a>
        <a
          href="/design-system"
          class="inline-flex min-h-10 items-center rounded-lg px-3.5 text-sm font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          Design System
        </a>
        <a
          href="/login"
          class="inline-flex min-h-10 items-center rounded-lg px-3.5 text-sm font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          Masuk
        </a>
        <Button href="/register" variant="cta" size="sm" class="ml-2 min-h-10 px-4 text-sm">
          Daftar SPMB
        </Button>
      </nav>

      <button
        type="button"
        onclick={() => {
          mobileMenuOpen = !mobileMenuOpen;
        }}
        aria-expanded={mobileMenuOpen}
        aria-controls="mobile-nav-panel"
        aria-label={mobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
        class="inline-flex size-11 items-center justify-center rounded-lg border border-border bg-background text-foreground hover:bg-muted md:hidden"
      >
        {#if mobileMenuOpen}
          <X class="size-5" strokeWidth={1.75} aria-hidden="true" />
        {:else}
          <Menu class="size-5" strokeWidth={1.75} aria-hidden="true" />
        {/if}
      </button>
    </div>

    {#if mobileMenuOpen}
      <nav
        id="mobile-nav-panel"
        aria-label="Navigasi mobile"
        class="border-t border-border bg-background px-4 py-4 md:hidden"
      >
        <div class="flex flex-col gap-2">
          <a
            href="/"
            onclick={() => {
              mobileMenuOpen = false;
            }}
            class="flex min-h-11 items-center rounded-lg bg-secondary px-3.5 text-sm font-semibold text-secondary-foreground"
          >
            Beranda
          </a>
          <a
            href="/design-system"
            onclick={() => {
              mobileMenuOpen = false;
            }}
            class="flex min-h-11 items-center rounded-lg px-3.5 text-sm font-semibold text-foreground hover:bg-muted"
          >
            Design System
          </a>
          <a
            href="/login"
            onclick={() => {
              mobileMenuOpen = false;
            }}
            class="flex min-h-11 items-center rounded-lg px-3.5 text-sm font-semibold text-foreground hover:bg-muted"
          >
            Masuk Portal
          </a>
          <Button href="/register" variant="cta" class="mt-1 w-full">Daftar Akun SPMB</Button>
        </div>
      </nav>
    {/if}
  </header>

  <main class="flex-1">
    <section class="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <div class="bg-brand-band rounded-2xl p-6 text-white shadow-sm sm:p-10 lg:p-12">
        <div class="max-w-3xl space-y-5">
          <p class="text-xs font-semibold uppercase tracking-[0.08em] text-amber-300">
            Milestone 1 · Fondasi Sistem
          </p>
          <h1 class="font-display text-3xl font-extrabold leading-[1.15] tracking-tight sm:text-4xl lg:text-5xl">
            Portal Profil Sekolah & SPMB Daring {SCHOOL_IDENTITY.name}
          </h1>
          <p class="max-w-2xl text-base leading-relaxed text-emerald-100/90">
            Fondasi teknis telah aktif dengan Design System Emerald Academic, skema PostgreSQL + RLS
            Supabase, autentikasi SSR, serta proteksi akses berbasis 4 peran. Halaman CMS publik
            lengkap akan dilanjutkan pada Milestone 2.
          </p>
          <div class="flex flex-col gap-3 pt-2 sm:flex-row sm:flex-wrap">
            <Button href="/design-system" variant="cta" size="lg">
              <LayoutGrid class="size-4" strokeWidth={1.75} aria-hidden="true" />
              Buka Design System
            </Button>
            <Button href="/login" variant="glass-outline" size="lg">
              <Lock class="size-4" strokeWidth={1.75} aria-hidden="true" />
              Masuk Portal Auth
            </Button>
          </div>
        </div>
      </div>
    </section>

    <section class="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
      <SectionHeader
        eyebrow="Kontrak Keamanan & Infrastruktur"
        title="Matriks Peran RBAC dan Status Fondasi"
        subtitle="Seluruh rute terproteksi diperiksa langsung oleh server middleware dan kebijakan Row Level Security."
        class="mb-8"
      />

      <div class="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>4 Peran Resmi Sistem (Tanpa Super Admin)</CardTitle>
            <CardDescription>
              Klik tautan uji rute terproteksi di bawah untuk memverifikasi pengalihan otomatis ke
              halaman masuk saat belum login.
            </CardDescription>
          </CardHeader>
          <CardContent class="space-y-4">
            <div class="grid gap-3 sm:grid-cols-2">
              {#each roles as role}
                {@const meta = ROLE_REGISTRY[role]}
                <div class="rounded-xl border border-border bg-muted/50 p-4">
                  <div class="flex items-center justify-between gap-2">
                    <span
                      class={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badgeClass}`}
                    >
                      {role}
                    </span>
                    <span class="text-xs font-medium text-muted-foreground">{meta.homePath}</span>
                  </div>
                  <p class="mt-2.5 font-display text-sm font-bold text-foreground">{meta.label}</p>
                  <p class="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {meta.description}
                  </p>
                </div>
              {/each}
            </div>

            <div class="flex flex-wrap items-center gap-3 border-t border-border pt-4">
              <Button href="/portal" variant="outline" size="sm">
                <ShieldCheck class="size-4" strokeWidth={1.75} aria-hidden="true" />
                Uji Guard /portal
              </Button>
              <Button href="/admin" variant="outline" size="sm">
                <ShieldCheck class="size-4" strokeWidth={1.75} aria-hidden="true" />
                Uji Guard /admin
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div class="flex items-center justify-between gap-2">
              <CardTitle>Status Milestone 1</CardTitle>
              <Badge variant={data.supabaseConfigured ? 'secondary' : 'accent'}>
                {data.supabaseConfigured ? 'Supabase Terhubung' : 'Menunggu .env'}
              </Badge>
            </div>
            <CardDescription>
              Status koneksi dibaca langsung dari environment server SvelteKit.
            </CardDescription>
          </CardHeader>
          <CardContent class="space-y-4">
            <Alert
              variant={data.supabaseConfigured ? 'success' : 'warning'}
              title={
                data.supabaseConfigured
                  ? 'Kredensial Supabase aktif'
                  : 'Kredensial Supabase belum diisi'
              }
            >
              {#if data.supabaseConfigured}
                Client SSR <code>@supabase/ssr</code> siap memproses sesi autentikasi dan kueri RLS.
              {:else}
                Salin <code>.env.example</code> menjadi <code>.env</code> lalu jalankan migrasi SQL
                pada proyek Supabase Anda untuk mengaktifkan sesi login.
              {/if}
            </Alert>

            <ul class="space-y-2.5 text-sm text-foreground">
              {#each milestoneChecklist as item}
                <li class="flex items-start gap-2.5">
                  <CheckCircle2
                    class="mt-0.5 size-4 shrink-0 text-primary"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span class="leading-snug">{item}</span>
                </li>
              {/each}
            </ul>

            <div class="flex min-w-0 items-start gap-2 rounded-lg bg-muted px-3.5 py-2.5 text-xs text-muted-foreground">
              <Database class="mt-0.5 size-4 shrink-0 text-primary" strokeWidth={1.75} aria-hidden="true" />
              <code class="min-w-0 break-all">
                supabase/migrations/20261203000001_initial_cms_spmb.sql
              </code>
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  </main>

  <footer class="border-t border-white/10 bg-[#0a362c] text-emerald-100">
    <div class="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
      <div class="space-y-1">
        <p class="font-display text-sm font-bold text-white">{SCHOOL_IDENTITY.name}</p>
        <p class="text-xs text-emerald-200/80">
          Milestone 1 Fondasi · Emerald Academic Design System & Supabase Auth RBAC
        </p>
      </div>
      <div class="flex flex-wrap items-center gap-4 text-xs font-medium">
        <a href="/design-system" class="hover:text-white hover:underline">Design System</a>
        <a href="/login" class="hover:text-white hover:underline">Masuk</a>
        <a href="/register" class="hover:text-white hover:underline">Daftar SPMB</a>
        <a href="/forgot-password" class="hover:text-white hover:underline">Lupa Sandi</a>
      </div>
    </div>
  </footer>
</div>
