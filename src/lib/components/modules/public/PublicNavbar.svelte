<script lang="ts">
  import { page } from '$app/state';
  import {
    Building2,
    GraduationCap,
    Home,
    LogIn,
    Menu,
    UserCircle2,
    X
  } from '@lucide/svelte';
  import { Button } from '#lib/components/ui/button';
  import { SCHOOL_IDENTITY } from '#lib/config/navigation';
  import type { ResolvedSiteSettings } from '#lib/server/services/cms.service';
  import type { Profile } from '#lib/types/database.types';

  interface Props {
    settings: ResolvedSiteSettings;
    profile: Profile | null;
  }

  let { settings, profile }: Props = $props();
  let mobileMenuOpen = $state(false);

  const primaryLinks = [
    { label: 'Beranda', href: '/' },
    { label: 'Profil', href: '/profil' },
    { label: 'Guru & Staf', href: '/guru' },
    { label: 'Berita', href: '/berita' },
    { label: 'Agenda', href: '/agendas' },
    { label: 'Unduhan', href: '/unduhan' },
    { label: 'Info SPMB', href: '/spmb' }
  ];

  const drawerExtraLinks = [
    { label: 'Prestasi', href: '/prestasi' },
    { label: 'Ekstrakurikuler', href: '/ekstrakurikuler' },
    { label: 'Galeri Foto & Video', href: '/galeri' }
  ];

  const portalHref = $derived(
    profile ? (profile.role === 'student' ? '/portal' : '/admin') : '/login'
  );
  const portalLabel = $derived(
    profile ? (profile.role === 'student' ? 'Portal Saya' : 'Dashboard') : 'Masuk'
  );

  function isActive(href: string): boolean {
    if (href === '/') return page.url.pathname === '/';
    return page.url.pathname === href || page.url.pathname.startsWith(`${href}/`);
  }

  function handleWindowKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape' && mobileMenuOpen) {
      mobileMenuOpen = false;
    }
  }
</script>

<svelte:window onkeydown={handleWindowKeydown} />

<header class="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur-xs">
  <div class="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
    <a href="/" class="inline-flex min-w-0 items-center gap-3 rounded-lg">
      <img
        src={settings.logoUrl || SCHOOL_IDENTITY.logoUrl}
        alt={`Logo ${settings.schoolName || SCHOOL_IDENTITY.name}`}
        width="44"
        height="44"
        decoding="async"
        class="size-11 shrink-0 rounded-xl border border-border/80 bg-white object-contain p-0.5"
      />
      <div class="min-w-0">
        <p class="truncate font-display text-sm font-bold leading-tight text-foreground">
          {settings.schoolName || SCHOOL_IDENTITY.name}
        </p>
        <p class="truncate text-[11px] text-muted-foreground">
          {settings.tagline || SCHOOL_IDENTITY.portalLabel}
        </p>
      </div>
    </a>

    <nav aria-label="Navigasi utama" class="hidden items-center gap-0.5 lg:flex">
      {#each primaryLinks as link}
        <a
          href={link.href}
          aria-current={isActive(link.href) ? 'page' : undefined}
          class={`inline-flex min-h-10 items-center rounded-lg px-3 text-sm font-semibold transition-colors ${
            isActive(link.href)
              ? 'bg-secondary text-secondary-foreground'
              : 'text-muted-foreground hover:bg-muted hover:text-foreground'
          }`}
        >
          {link.label}
        </a>
      {/each}
    </nav>

    <div class="hidden items-center gap-2 lg:flex">
      <Button href={portalHref} variant="outline" size="sm" class="min-h-10 px-3.5 text-sm">
        <LogIn class="size-4" strokeWidth={1.75} aria-hidden="true" />
        {portalLabel}
      </Button>
      <Button href="/register" variant="cta" size="sm" class="min-h-10 px-4 text-sm">
        Daftar SPMB
      </Button>
    </div>

    <div class="flex items-center gap-2 lg:hidden">
      <Button href="/spmb" variant="cta" size="sm" class="min-h-10 px-3 text-xs">SPMB</Button>
      <button
        type="button"
        onclick={() => {
          mobileMenuOpen = !mobileMenuOpen;
        }}
        aria-expanded={mobileMenuOpen}
        aria-controls="public-mobile-nav"
        aria-label={mobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
        class="inline-flex size-11 items-center justify-center rounded-lg border border-border bg-background text-foreground hover:bg-muted"
      >
        {#if mobileMenuOpen}
          <X class="size-5" strokeWidth={1.75} aria-hidden="true" />
        {:else}
          <Menu class="size-5" strokeWidth={1.75} aria-hidden="true" />
        {/if}
      </button>
    </div>
  </div>

  {#if mobileMenuOpen}
    <nav
      id="public-mobile-nav"
      aria-label="Menu navigasi mobile"
      class="border-t border-border bg-background px-4 py-4 lg:hidden"
    >
      <div class="grid gap-1.5">
        {#each [...primaryLinks, ...drawerExtraLinks] as link}
          <a
            href={link.href}
            aria-current={isActive(link.href) ? 'page' : undefined}
            onclick={() => {
              mobileMenuOpen = false;
            }}
            class={`flex min-h-11 items-center rounded-lg px-3.5 text-sm font-semibold ${
              isActive(link.href)
                ? 'bg-secondary text-secondary-foreground'
                : 'text-foreground hover:bg-muted'
            }`}
          >
            {link.label}
          </a>
        {/each}
      </div>

      <div class="mt-4 grid grid-cols-2 gap-2 border-t border-border pt-4">
        <Button
          href={portalHref}
          variant="outline"
          onclick={() => {
            mobileMenuOpen = false;
          }}
        >
          {portalLabel}
        </Button>
        <Button
          href="/register"
          variant="cta"
          onclick={() => {
            mobileMenuOpen = false;
          }}
        >
          Daftar SPMB
        </Button>
      </div>
    </nav>
  {/if}
</header>

<nav
  aria-label="Navigasi cepat bawah"
  class="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 backdrop-blur-xs lg:hidden"
>
  <div class="grid grid-cols-4">
    <a
      href="/"
      aria-current={isActive('/') ? 'page' : undefined}
      class={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
        isActive('/') ? 'text-primary' : 'text-muted-foreground'
      }`}
    >
      <Home class="size-5" strokeWidth={1.75} aria-hidden="true" />
      <span>Beranda</span>
    </a>
    <a
      href="/profil"
      aria-current={isActive('/profil') ? 'page' : undefined}
      class={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
        isActive('/profil') ? 'text-primary' : 'text-muted-foreground'
      }`}
    >
      <Building2 class="size-5" strokeWidth={1.75} aria-hidden="true" />
      <span>Profil</span>
    </a>
    <a
      href="/spmb"
      aria-current={isActive('/spmb') ? 'page' : undefined}
      class={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
        isActive('/spmb') ? 'text-primary' : 'text-muted-foreground'
      }`}
    >
      <GraduationCap class="size-5" strokeWidth={1.75} aria-hidden="true" />
      <span>Info SPMB</span>
    </a>
    <a
      href={portalHref}
      class="flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-muted-foreground"
    >
      <UserCircle2 class="size-5" strokeWidth={1.75} aria-hidden="true" />
      <span>{portalLabel}</span>
    </a>
  </div>
</nav>
