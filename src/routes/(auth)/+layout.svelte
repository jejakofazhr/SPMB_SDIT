<script lang="ts">
  import { ArrowLeft, ShieldCheck, FileCheck2, BellRing } from '@lucide/svelte';
  import type { Snippet } from 'svelte';
  import { SCHOOL_IDENTITY } from '#lib/config/navigation';

  interface Props {
    children?: Snippet;
  }

  let { children }: Props = $props();
</script>

<div class="min-h-screen bg-muted lg:grid lg:grid-cols-[440px_1fr]">
  <aside
    class="hidden flex-col justify-between bg-[#0a362c] p-10 text-emerald-50 lg:flex"
    aria-label="Informasi Portal Sekolah"
  >
    <div class="space-y-8">
      <a
        href="/"
        class="inline-flex items-center gap-3 rounded-lg text-white transition-opacity hover:opacity-90"
      >
        <img
          src={SCHOOL_IDENTITY.logoUrl}
          alt={`Logo ${SCHOOL_IDENTITY.name}`}
          width="44"
          height="44"
          decoding="async"
          class="size-11 shrink-0 rounded-xl bg-white object-contain p-1"
        />
        <div>
          <p class="font-display text-sm font-bold leading-tight text-white">
            {SCHOOL_IDENTITY.name}
          </p>
          <p class="text-xs text-emerald-200/80">{SCHOOL_IDENTITY.portalLabel}</p>
        </div>
      </a>

      <div class="space-y-3 pt-4">
        <p class="text-xs font-semibold uppercase tracking-[0.08em] text-amber-300">
          Akses Terpadu SPMB & CMS
        </p>
        <h2 class="font-display text-2xl font-bold leading-snug text-white">
          Satu akun untuk pendaftaran siswa dan pengelolaan portal sekolah.
        </h2>
        <p class="text-sm leading-relaxed text-emerald-100/80">
          Orang tua calon siswa dapat melengkapi biodata, mengunggah berkas privat, serta memantau
          hasil verifikasi panitia secara bertahap.
        </p>
      </div>

      <ul class="space-y-4 border-t border-white/15 pt-6 text-sm text-emerald-100/90">
        <li class="flex items-start gap-3">
          <ShieldCheck class="mt-0.5 size-5 shrink-0 text-amber-300" strokeWidth={1.75} aria-hidden="true" />
          <span>Sesi autentikasi terproteksi cookie HTTP-only dan kontrol peran di server serta database.</span>
        </li>
        <li class="flex items-start gap-3">
          <FileCheck2 class="mt-0.5 size-5 shrink-0 text-amber-300" strokeWidth={1.75} aria-hidden="true" />
          <span>Berkas pendaftaran tersimpan di bucket privat dengan tautan bertanda tangan sementara.</span>
        </li>
        <li class="flex items-start gap-3">
          <BellRing class="mt-0.5 size-5 shrink-0 text-amber-300" strokeWidth={1.75} aria-hidden="true" />
          <span>Pembaruan status verifikasi, revisi berkas, dan bukti pendaftaran tercatat dalam riwayat.</span>
        </li>
      </ul>
    </div>

    <div class="flex items-center justify-between border-t border-white/15 pt-6 text-xs text-emerald-200/80">
      <span>{SCHOOL_IDENTITY.shortName}</span>
      <a href="/design-system" class="underline-offset-4 hover:text-white hover:underline">
        Design System
      </a>
    </div>
  </aside>

  <div class="flex min-h-screen flex-col">
    <header class="flex items-center justify-between border-b border-border bg-background px-4 py-3.5 sm:px-6 lg:hidden">
      <a href="/" class="inline-flex items-center gap-2.5">
        <img
          src={SCHOOL_IDENTITY.logoUrl}
          alt={`Logo ${SCHOOL_IDENTITY.name}`}
          width="36"
          height="36"
          decoding="async"
          class="size-9 shrink-0 rounded-lg border border-border/80 bg-white object-contain p-0.5"
        />
        <span class="font-display text-sm font-bold text-foreground">
          {SCHOOL_IDENTITY.shortName}
        </span>
      </a>
      <a
        href="/"
        class="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold text-muted-foreground hover:bg-muted hover:text-foreground"
      >
        <ArrowLeft class="size-4" strokeWidth={1.75} aria-hidden="true" />
        Beranda
      </a>
    </header>

    <main class="flex flex-1 items-center justify-center px-4 py-8 sm:px-6 lg:p-12">
      <div class="w-full max-w-md space-y-5">
        <div class="hidden lg:block">
          <a
            href="/"
            class="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft class="size-4" strokeWidth={1.75} aria-hidden="true" />
            Kembali ke Beranda
          </a>
        </div>

        {@render children?.()}
      </div>
    </main>
  </div>
</div>
