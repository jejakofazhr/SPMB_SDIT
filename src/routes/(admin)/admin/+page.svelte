<script lang="ts">
  import { page } from '$app/state';
  import { EmptyState, SectionHeader } from '#lib/components/shared';
  import { Alert } from '#lib/components/ui/alert';
  import { Card, CardContent } from '#lib/components/ui/card';
  import { SCHOOL_IDENTITY } from '#lib/config/navigation';
  import type { PageData } from './$types';

  interface Props {
    data: PageData;
  }

  let { data }: Props = $props();
  const denied = $derived(page.url.searchParams.get('denied') === '1');
</script>

<svelte:head>
  <title>Ringkasan Admin | {SCHOOL_IDENTITY.name}</title>
</svelte:head>

<div class="mx-auto max-w-5xl space-y-6">
  <SectionHeader
    eyebrow="Panel Admin Terpadu"
    headingLevel="h1"
    title="Ringkasan Pengelolaan Sekolah"
    subtitle={`Masuk sebagai ${data.profile?.full_name || data.user?.email || 'Staf'} (${data.profile?.role ?? 'admin'}).`}
  />

  {#if denied}
    <Alert variant="warning" title="Akses rute dibatasi">
      Peran akun Anda tidak memiliki izin untuk membuka modul tersebut.
    </Alert>
  {/if}

  <Card>
    <CardContent class="pt-6">
      <EmptyState
        variant="empty"
        title="Modul CMS & Verifikasi SPMB dimulai pada Milestone 2"
        description="Fondasi autentikasi SSR, Sidebar 10 menu per peran, dan proteksi rute RBAC sudah aktif."
        actionLabel="Buka Design System"
        actionHref="/design-system"
      />
    </CardContent>
  </Card>
</div>
