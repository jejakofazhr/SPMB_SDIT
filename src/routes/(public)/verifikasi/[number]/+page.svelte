<script lang="ts">
  import { CheckCircle2, ShieldAlert } from '@lucide/svelte';
  import { StatusBadge } from '#lib/components/shared';
  import { Button } from '#lib/components/ui/button';
  import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card';
  import { SELECTION_TRACK_META } from '#lib/schemas/spmb.schema';
  import { formatDateID } from '#lib/utils/format';
  import type { PageData } from './$types';

  interface Props {
    data: PageData;
  }

  let { data }: Props = $props();
</script>

<svelte:head>
  <title>Verifikasi Kartu {data.regNo} | {data.settings.schoolName}</title>
</svelte:head>

<section class="bg-muted py-12 lg:py-16">
  <div class="mx-auto max-w-xl px-4 sm:px-6">
    {#if data.card}
      <Card class="overflow-hidden shadow-sm">
        <div class="bg-[#0a362c] p-6 text-white">
          <div class="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-amber-300">
            <CheckCircle2 class="size-4" strokeWidth={2} aria-hidden="true" />
            <span>Kartu Pendaftaran Terdaftar</span>
          </div>
          <h1 class="mt-2 font-display text-2xl font-extrabold">
            {data.card.registration_number}
          </h1>
          <p class="mt-1 text-xs text-emerald-100/85">{data.settings.schoolName}</p>
        </div>

        <CardContent class="space-y-5 pt-6">
          <div class="flex items-center justify-between gap-2 rounded-xl border border-border bg-muted/50 px-4 py-3">
            <span class="text-xs font-semibold text-muted-foreground">Status Resmi</span>
            <StatusBadge status={data.card.status} />
          </div>

          <dl class="grid grid-cols-2 gap-4 text-sm">
            <div>
              <dt class="text-xs text-muted-foreground">Inisial Nama Siswa</dt>
              <dd class="font-display font-bold text-foreground">{data.card.masked_name}</dd>
            </div>
            <div>
              <dt class="text-xs text-muted-foreground">Tahun Ajaran</dt>
              <dd class="font-semibold text-foreground">{data.card.academic_year}</dd>
            </div>
            <div>
              <dt class="text-xs text-muted-foreground">Gelombang</dt>
              <dd class="font-semibold text-foreground">{data.card.wave_name}</dd>
            </div>
            <div>
              <dt class="text-xs text-muted-foreground">Jalur Seleksi</dt>
              <dd class="font-semibold text-foreground">
                {SELECTION_TRACK_META[data.card.track].label}
              </dd>
            </div>
            {#if data.card.submitted_at}
              <div>
                <dt class="text-xs text-muted-foreground">Tanggal Kirim</dt>
                <dd class="font-medium tabular-nums">{formatDateID(data.card.submitted_at)}</dd>
              </div>
            {/if}
            {#if data.card.verified_at}
              <div>
                <dt class="text-xs text-muted-foreground">Tanggal Verifikasi</dt>
                <dd class="font-medium tabular-nums">{formatDateID(data.card.verified_at)}</dd>
              </div>
            {/if}
          </dl>

          <p class="border-t border-border pt-4 text-xs leading-relaxed text-muted-foreground">
            Demi privasi data pribadi siswa, halaman verifikasi QR publik hanya menampilkan inisial
            nama dan status resmi pendaftaran.
          </p>

          <div class="flex flex-wrap gap-2">
            <Button href="/login" variant="default" size="sm">Masuk Portal SPMB</Button>
            <Button href="/" variant="outline" size="sm">Kembali ke Beranda</Button>
          </div>
        </CardContent>
      </Card>
    {:else}
      <Card>
        <CardHeader>
          <div class="mb-2 flex size-12 items-center justify-center rounded-xl bg-red-50 text-destructive">
            <ShieldAlert class="size-6" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <CardTitle as="h1" class="text-xl">Nomor Registrasi Tidak Ditemukan</CardTitle>
          <CardDescription>
            Nomor <code>{data.regNo}</code> tidak terdaftar atau pendaftaran belum dikirim secara resmi.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button href="/spmb" variant="default">Lihat Informasi SPMB</Button>
        </CardContent>
      </Card>
    {/if}
  </div>
</section>
