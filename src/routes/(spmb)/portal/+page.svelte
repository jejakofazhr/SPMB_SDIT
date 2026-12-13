<script lang="ts">
  import {
    ArrowRight,
    FileCheck2,
    FileDown,
    Lock,
    LogOut,
    ShieldCheck
  } from '@lucide/svelte';
  import { PrivateDocUploader, StatusStepper } from '#lib/components/modules/spmb';
  import CorrectionForm from '#lib/components/modules/spmb/CorrectionForm.svelte';
  import { EmptyState, StatusBadge } from '#lib/components/shared';
  import { Alert } from '#lib/components/ui/alert';
  import { Badge } from '#lib/components/ui/badge';
  import { Button } from '#lib/components/ui/button';
  import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card';
  import { SCHOOL_IDENTITY } from '#lib/config/navigation';
  import { SELECTION_TRACK_META, SPMB_DOCUMENT_SPECS } from '#lib/schemas/spmb.schema';
  import type { RegistrationDocument } from '#lib/types/database.types';
  import { formatDateID, formatSpmbSchedule } from '#lib/utils/format';
  import type { PageData } from './$types';

  interface Props {
    data: PageData;
  }

  let { data }: Props = $props();
  let documents = $state<RegistrationDocument[]>([]);

  $effect(() => {
    documents = data.bundle.documents;
  });

  const reg = $derived(data.bundle.registration);
  const isLocked = $derived(
    Boolean(
      reg &&
        (reg.status === 'pending_verification' ||
          reg.status === 'verified' ||
          reg.status === 'accepted' ||
          reg.status === 'rejected')
    )
  );
  const canEdit = $derived(!data.archived && reg?.status === 'draft');

  function findDoc(docType: string): RegistrationDocument | null {
    return documents.find((d) => d.doc_type === docType) ?? null;
  }

  function handleDocChange(docType: string, updated: RegistrationDocument | null) {
    if (!updated) {
      documents = documents.filter((d) => d.doc_type !== docType);
      return;
    }
    const exists = documents.some((d) => d.doc_type === docType);
    documents = exists
      ? documents.map((d) => (d.doc_type === docType ? updated : d))
      : [...documents, updated];
  }
</script>

<svelte:head>
  <title>Portal Status SPMB | {SCHOOL_IDENTITY.name}</title>
</svelte:head>

<div class="min-h-screen bg-muted">
  <header class="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur-xs">
    <div class="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
      <a href="/" class="flex items-center gap-3">
        <img
          src={SCHOOL_IDENTITY.logoUrl}
          alt={`Logo ${SCHOOL_IDENTITY.name}`}
          width="40"
          height="40"
          decoding="async"
          class="size-10 shrink-0 rounded-xl border border-border/80 bg-white object-contain p-0.5"
        />
        <div>
          <p class="font-display text-sm font-bold text-foreground">Portal Calon Siswa SPMB</p>
          <p class="text-xs text-muted-foreground">{SCHOOL_IDENTITY.name}</p>
        </div>
      </a>

      <div class="flex items-center gap-2">
        <Button href="/spmb" variant="ghost" size="sm">Info SPMB</Button>
        <form method="POST" action="/auth/logout">
          <Button type="submit" variant="outline" size="sm">
            <LogOut class="size-4" strokeWidth={1.75} aria-hidden="true" />
            Keluar
          </Button>
        </form>
      </div>
    </div>
  </header>

  <main class="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
    {#if data.archived}
      <Button href="/portal" variant="outline">Kembali ke portal</Button>
    {/if}
    {#if reg}
      <Card>
        <CardHeader class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div class="space-y-1">
            <p class="text-xs font-semibold uppercase tracking-[0.08em] text-primary">
              Nomor Registrasi · {reg.registration_number}
            </p>
            <CardTitle as="h1" class="text-2xl">{reg.full_name}</CardTitle>
            <CardDescription>
              {data.bundle.academicYear?.name ? `TA ${data.bundle.academicYear.name} · ` : ''}
              {data.bundle.wave?.name ?? 'Gelombang SPMB'} · Jalur {SELECTION_TRACK_META[reg.track].label}
            </CardDescription>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <StatusBadge status={reg.status} />
            {#if reg.status !== 'draft'}
              <Button
                href={`/api/spmb/proof/${reg.id}`}
                target="_blank"
                rel="noreferrer"
                variant="cta"
                size="sm"
              >
                <FileDown class="size-4" strokeWidth={1.75} aria-hidden="true" />
                Unduh Kartu PDF
              </Button>
            {/if}
          </div>
        </CardHeader>

        <CardContent class="space-y-6">
          <StatusStepper status={reg.status} />

          {#if data.archived}
            <Alert variant="info" title="Arsip tahun ajaran {data.bundle.academicYear?.name}">
              Pendaftaran ini hanya dapat dibaca. Data dan berkas tidak dapat diubah.
            </Alert>
          {:else if reg.status === 'revision_needed'}
            {#if data.round}
              {#key data.round.id + ':' + data.round.version}
                <CorrectionForm registration={reg} round={data.round} documents={data.bundle.documents} />
              {/key}
            {:else}
              <Alert variant="warning" title="Menunggu konfirmasi panitia">
                {reg.verification_notes ?? ''} Hubungi panitia untuk memastikan daftar koreksi sebelum mengedit.
              </Alert>
            {/if}
          {:else if isLocked}
            <Alert variant="info" title="Formulir pendaftaran dalam mode baca saja">
              <div class="flex items-start gap-2">
                <Lock class="mt-0.5 size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>
                  Data dan dokumen pendaftaran terkunci secara otomatis karena status saat ini
                  sedang dalam verifikasi panitia atau sudah ditetapkan.
                </span>
              </div>
            </Alert>
          {:else if reg.status === 'draft'}
            <div class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-secondary/50 p-4">
              <div class="space-y-0.5">
                <p class="font-display text-sm font-bold text-foreground">
                  Pendaftaran masih berstatus Draf
                </p>
                <p class="text-xs text-muted-foreground">
                  Lengkapi 4 langkah formulir dan unggah berkas wajib lalu klik Kirim Pendaftaran.
                </p>
              </div>
              <Button href="/portal/daftar" variant="cta" size="sm">
                Lanjutkan Draf
                <ArrowRight class="size-4" strokeWidth={1.75} aria-hidden="true" />
              </Button>
            </div>
          {/if}
        </CardContent>
      </Card>

      <Card>
        <CardHeader class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Daftar Dokumen Persyaratan Privat</CardTitle>
            <CardDescription>
              Berkas disimpan di brankas privat <code>spmb-private</code> dan hanya dapat dibuka
              oleh pemilik akun serta panitia verifikator.
            </CardDescription>
          </div>
          {#if canEdit}
            <Button href="/portal/daftar?step=4" variant="outline" size="sm">
              <FileCheck2 class="size-4" strokeWidth={1.75} aria-hidden="true" />
              Kelola di Wizard
            </Button>
          {/if}
        </CardHeader>
        <CardContent class="space-y-3">
          {#each SPMB_DOCUMENT_SPECS as spec}
            {@const doc = findDoc(spec.type)}
            {#if doc || spec.required}
              <PrivateDocUploader
                {spec}
                registrationId={reg.id}
                document={doc}
                editable={canEdit}
                canDeleteDraft={canEdit}
                onChanged={(updated) => handleDocChange(spec.type, updated)}
              />
            {/if}
          {/each}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Riwayat Status Pendaftaran</CardTitle>
          <CardDescription>Catatan otomatis setiap perubahan status pendaftaran Anda.</CardDescription>
        </CardHeader>
        <CardContent>
          {#if data.bundle.logs.length > 0}
            <ol class="space-y-2.5">
              {#each data.bundle.logs as log}
                <li class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-muted/40 px-4 py-3 text-sm">
                  <div class="flex flex-wrap items-center gap-2">
                    <StatusBadge status={log.to_status} showDot={false} />
                    <span class="text-foreground">{log.note || 'Status diperbarui'}</span>
                  </div>
                  <Badge variant="outline" class="tabular-nums">
                    {formatDateID(log.created_at)}
                  </Badge>
                </li>
              {/each}
            </ol>
          {:else}
            <EmptyState variant="empty" title="Belum ada riwayat perubahan status" />
          {/if}
        </CardContent>
      </Card>
    {:else}
      <Card>
        <CardHeader>
          <p class="text-xs font-semibold uppercase tracking-[0.08em] text-primary">
            Halo, {data.profile?.full_name || data.user?.email || 'Calon Siswa'}
          </p>
          <CardTitle as="h1" class="text-2xl">{data.waveContext.waves.length ? 'Mulai Pendaftaran SPMB Daring' : 'Pendaftaran ditutup'}</CardTitle>
          <CardDescription>
            {data.waveContext.activeYear ? 'Belum ada pendaftaran Anda untuk tahun ajaran ' + data.waveContext.activeYear.name + '.' : 'Belum ada tahun ajaran aktif.'}
          </CardDescription>
        </CardHeader>
        <CardContent class="space-y-5">
          {#if data.waveContext.activeYear && data.waveContext.waves.length > 0}
            <div class="grid gap-4 sm:grid-cols-2">
              {#each data.waveContext.waves as wave}
                <div class="rounded-xl border border-emerald-200 bg-secondary/40 p-4">
                  <div class="flex items-center justify-between gap-2">
                    <Badge variant="secondary">TA {data.waveContext.activeYear.name}</Badge>
                    <span class="text-xs font-bold text-primary tabular-nums">
                      Sisa kuota {wave.remainingQuota}/{wave.quota}
                    </span>
                  </div>
                  <p class="mt-2 font-display text-base font-bold text-foreground">{wave.name}</p>
                  <p class="mt-1 text-xs text-muted-foreground tabular-nums">
                    {formatSpmbSchedule(wave.start_at)} s.d. {formatSpmbSchedule(wave.end_at)}
                  </p>
                </div>
              {/each}
            </div>
            <div>
              <Button href="/portal/daftar" variant="cta" size="lg">
                Mulai Formulir 4 Langkah
                <ArrowRight class="size-4" strokeWidth={1.75} aria-hidden="true" />
              </Button>
            </div>
          {:else}
            <EmptyState
              variant="empty"
              title="Belum ada gelombang pendaftaran yang dibuka"
              description="Belum ada gelombang terbuka dengan sisa kuota. Silakan cek kembali secara berkala."
              actionLabel="Buka Pusat Unduhan"
              actionHref="/unduhan"
            />
          {/if}
        </CardContent>
      </Card>
    {/if}

    {#if data.history.length}
      <Card>
        <CardHeader>
          <CardTitle>Riwayat Pendaftaran per Tahun Ajaran</CardTitle>
        </CardHeader>
        <CardContent class="space-y-2">
          {#each data.history as record (record.id)}
            <a href={`/portal?riwayat=${record.id}`} aria-current={record.id === reg?.id ? 'page' : undefined}
              class="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 hover:bg-muted aria-[current=page]:border-primary">
              <span>
                <strong>TA {record.wave.year.name} · {record.wave.name}</strong>
                <span class="block text-sm">{record.full_name} · {record.registration_number}</span>
              </span>
              <StatusBadge status={record.status} />
            </a>
          {/each}
        </CardContent>
      </Card>
    {/if}

    <div class="flex items-center gap-2 text-xs text-muted-foreground">
      <ShieldCheck class="size-4 text-primary" strokeWidth={1.75} aria-hidden="true" />
      <span>Data pribadi dan dokumen SPMB dilindungi RLS Supabase dan Signed URL privat 5 menit.</span>
    </div>
  </main>
</div>
