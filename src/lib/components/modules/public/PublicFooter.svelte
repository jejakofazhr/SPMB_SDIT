<script lang="ts">
  import { Mail, MapPin, MessageCircle, Phone } from '@lucide/svelte';
  import { SCHOOL_IDENTITY } from '#lib/config/navigation';
  import type { ResolvedSiteSettings } from '#lib/server/services/cms.service';
  import { buildWhatsAppUrl } from '#lib/utils/format';

  interface Props {
    settings: ResolvedSiteSettings;
  }

  let { settings }: Props = $props();

  const waUrl = $derived(
    settings.whatsappNumber
      ? buildWhatsAppUrl(
          settings.whatsappNumber,
          `Assalamualaikum, saya ingin menanyakan informasi mengenai ${settings.schoolName}.`
        )
      : null
  );
</script>

<footer class="border-t border-white/10 bg-[#0a362c] pb-20 text-emerald-100 lg:pb-0">
  <div class="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1.4fr_1fr_1fr] lg:px-8">
    <div class="space-y-4">
      <div class="flex items-center gap-3">
        <img
          src={settings.logoUrl || SCHOOL_IDENTITY.logoUrl}
          alt={`Logo ${settings.schoolName}`}
          width="44"
          height="44"
          loading="lazy"
          decoding="async"
          class="size-11 shrink-0 rounded-xl bg-white object-contain p-1"
        />
        <div>
          <p class="font-display text-base font-bold text-white">{settings.schoolName}</p>
          {#if settings.tagline}
            <p class="text-xs text-emerald-200/80">{settings.tagline}</p>
          {/if}
        </div>
      </div>

      <ul class="space-y-2.5 text-sm text-emerald-100/85">
        <li class="flex items-start gap-2.5">
          <MapPin class="mt-0.5 size-4 shrink-0 text-amber-300" strokeWidth={1.75} aria-hidden="true" />
          <span>{settings.address || '[Alamat lengkap sekolah diisi melalui Pengaturan Admin]'}</span>
        </li>
        {#if settings.phone}
          <li class="flex items-center gap-2.5">
            <Phone class="size-4 shrink-0 text-amber-300" strokeWidth={1.75} aria-hidden="true" />
            <span>{settings.phone}</span>
          </li>
        {/if}
        {#if settings.email}
          <li class="flex items-center gap-2.5">
            <Mail class="size-4 shrink-0 text-amber-300" strokeWidth={1.75} aria-hidden="true" />
            <a href={`mailto:${settings.email}`} class="hover:text-white hover:underline">
              {settings.email}
            </a>
          </li>
        {/if}
      </ul>
    </div>

    <div class="space-y-3">
      <h2 class="font-display text-sm font-bold uppercase tracking-[0.06em] text-amber-300">
        Profil & Informasi
      </h2>
      <ul class="grid grid-cols-2 gap-2 text-sm text-emerald-100/85">
        <li><a href="/profil" class="hover:text-white hover:underline">Profil Sekolah</a></li>
        <li><a href="/guru" class="hover:text-white hover:underline">Guru & Staf</a></li>
        <li><a href="/berita" class="hover:text-white hover:underline">Berita</a></li>
        <li><a href="/agendas" class="hover:text-white hover:underline">Agenda Sekolah</a></li>
        <li><a href="/prestasi" class="hover:text-white hover:underline">Prestasi</a></li>
        <li><a href="/ekstrakurikuler" class="hover:text-white hover:underline">Ekstrakurikuler</a></li>
        <li><a href="/galeri" class="hover:text-white hover:underline">Galeri Media</a></li>
        <li><a href="/unduhan" class="hover:text-white hover:underline">Pusat Unduhan</a></li>
      </ul>
    </div>

    <div class="space-y-3">
      <h2 class="font-display text-sm font-bold uppercase tracking-[0.06em] text-amber-300">
        Layanan SPMB & Portal
      </h2>
      <ul class="space-y-2 text-sm text-emerald-100/85">
        <li><a href="/spmb" class="hover:text-white hover:underline">Informasi & Syarat SPMB</a></li>
        <li><a href="/register" class="hover:text-white hover:underline">Daftar Akun Pendaftar</a></li>
        <li><a href="/login" class="hover:text-white hover:underline">Masuk Portal Siswa / Admin</a></li>
        <li><a href="/design-system" class="hover:text-white hover:underline">Design System</a></li>
      </ul>
    </div>
  </div>

  <div class="border-t border-white/10">
    <div class="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-4 text-xs text-emerald-200/75 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
      <p>&copy; {new Date().getFullYear()} {settings.schoolName}. Seluruh hak cipta dilindungi.</p>
      <div class="flex flex-wrap items-center gap-4">
        {#if settings.socialLinks.instagram}
          <a href={settings.socialLinks.instagram} target="_blank" rel="noreferrer" class="hover:text-white hover:underline">
            Instagram
          </a>
        {/if}
        {#if settings.socialLinks.youtube}
          <a href={settings.socialLinks.youtube} target="_blank" rel="noreferrer" class="hover:text-white hover:underline">
            YouTube
          </a>
        {/if}
        {#if settings.socialLinks.facebook}
          <a href={settings.socialLinks.facebook} target="_blank" rel="noreferrer" class="hover:text-white hover:underline">
            Facebook
          </a>
        {/if}
      </div>
    </div>
  </div>
</footer>

{#if waUrl}
  <a
    href={waUrl}
    target="_blank"
    rel="noreferrer"
    aria-label="Hubungi sekolah melalui WhatsApp"
    class="fixed bottom-18 right-4 z-40 inline-flex size-13 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg ring-2 ring-white transition-transform hover:scale-105 lg:bottom-6 lg:right-6"
  >
    <MessageCircle class="size-6" strokeWidth={1.75} aria-hidden="true" />
  </a>
{/if}
