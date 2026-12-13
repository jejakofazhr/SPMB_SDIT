<script lang="ts">
  import { CalendarPlus, Download, MapPin, Search } from '@lucide/svelte';
  import { EmptyState, SectionHeader, StatusBadge } from '#lib/components/shared';
  import { Button } from '#lib/components/ui/button';
  import { Card } from '#lib/components/ui/card';
  import { Input } from '#lib/components/ui/input';
  import type { AgendaStatus } from '#lib/types/database.types';
  import { formatAgendaBadge, formatDateID } from '#lib/utils/format';
  import { buildGoogleCalendarUrl } from '#lib/utils/ics';
  import type { PageData } from './$types';

  interface Props {
    data: PageData;
  }

  let { data }: Props = $props();

  let searchQuery = $state('');
  let statusFilter = $state<'all' | AgendaStatus>('all');

  const statusOptions: Array<{ value: 'all' | AgendaStatus; label: string }> = [
    { value: 'all', label: 'Semua Status' },
    { value: 'upcoming', label: 'Akan Datang' },
    { value: 'ongoing', label: 'Berlangsung' },
    { value: 'completed', label: 'Selesai' }
  ];

  const filteredAgendas = $derived(
    data.agendas.filter((agenda) => {
      const matchesStatus = statusFilter === 'all' || agenda.status === statusFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        agenda.title.toLowerCase().includes(q) ||
        (agenda.location ?? '').toLowerCase().includes(q) ||
        (agenda.description ?? '').toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    })
  );
</script>

<svelte:head>
  <title>Agenda Sekolah | {data.settings.schoolName}</title>
  <meta
    name="description"
    content={`Jadwal kegiatan akademik, keislaman, dan agenda resmi ${data.settings.schoolName}.`}
  />
</svelte:head>

<section class="border-b border-border bg-muted/60 py-10 lg:py-14">
  <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
    <nav aria-label="Breadcrumb" class="mb-3 text-xs font-medium text-muted-foreground">
      <a href="/" class="hover:text-primary hover:underline">Beranda</a>
      <span class="mx-1.5">/</span>
      <span class="text-foreground">Agenda Sekolah</span>
    </nav>

    <SectionHeader
      headingLevel="h1"
      title="Agenda & Kalender Kegiatan"
      subtitle="Simpan jadwal kegiatan sekolah ke Google Calendar atau unduh berkas kalender (.ics)."
    />
  </div>
</section>

<section class="bg-background py-12 lg:py-16">
  <div class="mx-auto max-w-7xl space-y-8 px-4 sm:px-6 lg:px-8">
    <div class="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
      <div class="relative w-full lg:max-w-sm">
        <Search
          class="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          strokeWidth={1.75}
          aria-hidden="true"
        />
        <label for="agenda-search" class="sr-only">Cari agenda sekolah</label>
        <Input
          id="agenda-search"
          type="search"
          bind:value={searchQuery}
          placeholder="Cari nama kegiatan atau lokasi..."
          class="pl-10"
        />
      </div>

      <div class="flex flex-wrap gap-2" role="group" aria-label="Filter status agenda">
        {#each statusOptions as option}
          <button
            type="button"
            aria-pressed={statusFilter === option.value}
            onclick={() => {
              statusFilter = option.value;
            }}
            class={`min-h-10 rounded-full border px-4 text-xs font-semibold transition-colors ${
              statusFilter === option.value
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-card text-foreground hover:bg-muted'
            }`}
          >
            {option.label}
          </button>
        {/each}
      </div>
    </div>

    {#if filteredAgendas.length > 0}
      <div class="space-y-4">
        {#each filteredAgendas as agenda}
          {@const badge = formatAgendaBadge(agenda.start_at)}
          <Card class="p-5 sm:p-6">
            <div class="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div class="flex items-start gap-4">
                <div class="flex w-16 shrink-0 flex-col items-center justify-center rounded-xl bg-primary py-3 text-white">
                  <span class="font-display text-2xl font-extrabold leading-none tabular-nums">
                    {badge.day}
                  </span>
                  <span class="mt-1 text-[11px] font-semibold uppercase tracking-wider text-emerald-100">
                    {badge.month}
                  </span>
                </div>

                <div class="min-w-0 space-y-1.5">
                  <div class="flex flex-wrap items-center gap-2">
                    <StatusBadge status={agenda.status} />
                    <span class="text-xs font-medium text-muted-foreground tabular-nums">
                      {formatDateID(agenda.start_at)}
                    </span>
                  </div>
                  <h2 class="font-display text-lg font-bold text-foreground">{agenda.title}</h2>
                  {#if agenda.description}
                    <p class="max-w-2xl text-sm leading-relaxed text-muted-foreground">
                      {agenda.description}
                    </p>
                  {/if}
                  {#if agenda.location}
                    <p class="flex items-center gap-1.5 text-xs font-medium text-primary">
                      <MapPin class="size-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                      <span>{agenda.location}</span>
                    </p>
                  {/if}
                </div>
              </div>

              <div class="flex shrink-0 flex-wrap gap-2">
                <Button href={`/agendas/${agenda.id}/ics`} variant="outline" size="sm">
                  <Download class="size-4" strokeWidth={1.75} aria-hidden="true" />
                  Unduh .ics
                </Button>
                <Button
                  href={buildGoogleCalendarUrl(agenda)}
                  target="_blank"
                  rel="noreferrer"
                  variant="secondary"
                  size="sm"
                >
                  <CalendarPlus class="size-4" strokeWidth={1.75} aria-hidden="true" />
                  Google Calendar
                </Button>
              </div>
            </div>
          </Card>
        {/each}
      </div>
    {:else}
      <EmptyState
        variant="empty"
        title="Belum ada agenda pada filter ini"
        description={searchQuery || statusFilter !== 'all'
          ? 'Ubah kata kunci pencarian atau pilih Semua Status.'
          : 'Agenda kegiatan sekolah akan tampil di sini setelah ditambahkan di Panel Admin.'}
        actionLabel={searchQuery || statusFilter !== 'all' ? 'Reset Filter' : undefined}
        onAction={searchQuery || statusFilter !== 'all'
          ? () => {
              searchQuery = '';
              statusFilter = 'all';
            }
          : undefined}
      />
    {/if}
  </div>
</section>
