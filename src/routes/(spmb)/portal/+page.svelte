<script lang="ts">
  import { LogOut, ShieldCheck } from '@lucide/svelte';
  import { EmptyState, StatusBadge } from '#lib/components/shared';
  import { Button } from '#lib/components/ui/button';
  import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card';
  import { SCHOOL_IDENTITY } from '#lib/config/navigation';
  import type { PageData } from './$types';

  interface Props {
    data: PageData;
  }

  let { data }: Props = $props();
</script>

<svelte:head>
  <title>Portal SPMB Siswa | {SCHOOL_IDENTITY.name}</title>
</svelte:head>

<div class="min-h-screen bg-muted">
  <header class="border-b border-border bg-background">
    <div class="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
      <div class="flex items-center gap-3">
        <span class="flex size-9 items-center justify-center rounded-lg bg-primary text-[11px] font-bold text-white">
          [LOGO]
        </span>
        <div>
          <p class="font-display text-sm font-bold text-foreground">Portal Calon Siswa SPMB</p>
          <p class="text-xs text-muted-foreground">{SCHOOL_IDENTITY.name}</p>
        </div>
      </div>

      <form method="POST" action="/auth/logout">
        <Button type="submit" variant="outline" size="sm">
          <LogOut class="size-4" strokeWidth={1.75} aria-hidden="true" />
          Keluar
        </Button>
      </form>
    </div>
  </header>

  <main class="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
    <Card>
      <CardHeader class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle as="h1" class="text-2xl">
            Halo, {data.profile?.full_name || data.user?.email || 'Calon Siswa'}
          </CardTitle>
          <CardDescription>
            Sesi Anda terverifikasi sebagai peran <code>{data.profile?.role ?? 'student'}</code>.
          </CardDescription>
        </div>
        <StatusBadge status="draft" />
      </CardHeader>
      <CardContent>
        <EmptyState
          variant="empty"
          title="Formulir Pendaftaran SPMB disiapkan pada Milestone 3"
          description="Autentikasi akun dan proteksi rute /portal sudah aktif. Multi-Step Registration Wizard serta unggah berkas privat akan dibuka pada tahap berikutnya."
          actionLabel="Lihat Design System"
          actionHref="/design-system"
        />
      </CardContent>
    </Card>

    <div class="flex items-center gap-2 text-xs text-muted-foreground">
      <ShieldCheck class="size-4 text-primary" strokeWidth={1.75} aria-hidden="true" />
      <span>Rute dilindungi oleh src/hooks.server.ts dan kebijakan RLS tabel registrations.</span>
    </div>
  </main>
</div>
