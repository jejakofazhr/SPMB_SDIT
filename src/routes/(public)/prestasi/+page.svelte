<script lang="ts">
  import { EmptyState, SectionHeader, SmartImage } from '#lib/components/shared';
  import { Badge } from '#lib/components/ui/badge';
  import { Card, CardContent } from '#lib/components/ui/card';
  import { formatDateID } from '#lib/utils/format';
  import type { PageData } from './$types';

  interface Props {
    data: PageData;
  }

  let { data }: Props = $props();
  let selectedLevel = $state('Semua');

  const levels = ['Semua', 'Sekolah', 'Kabupaten', 'Provinsi', 'Nasional', 'Internasional'];

  const filtered = $derived(
    selectedLevel === 'Semua'
      ? data.achievements
      : data.achievements.filter((item) => item.level.toLowerCase() === selectedLevel.toLowerCase())
  );
</script>

<svelte:head>
  <title>Prestasi Siswa | {data.settings.schoolName}</title>
  <meta
    name="description"
    content={`Daftar prestasi akademik, tahfidz, dan kompetisi siswa ${data.settings.schoolName}.`}
  />
</svelte:head>

<section class="border-b border-border bg-muted/60 py-10 lg:py-14">
  <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
    <nav aria-label="Breadcrumb" class="mb-3 text-xs font-medium text-muted-foreground">
      <a href="/" class="hover:text-primary hover:underline">Beranda</a>
      <span class="mx-1.5">/</span>
      <span class="text-foreground">Prestasi</span>
    </nav>

    <SectionHeader
      headingLevel="h1"
      title="Prestasi Membanggakan"
      subtitle="Dokumentasi pencapaian peserta didik di berbagai tingkat kompetisi."
    />
  </div>
</section>

<section class="bg-background py-12 lg:py-16">
  <div class="mx-auto max-w-7xl space-y-8 px-4 sm:px-6 lg:px-8">
    <div class="flex flex-wrap gap-2" role="group" aria-label="Filter tingkat prestasi">
      {#each levels as level}
        <button
          type="button"
          aria-pressed={selectedLevel === level}
          onclick={() => {
            selectedLevel = level;
          }}
          class={`min-h-10 rounded-full border px-4 text-xs font-semibold transition-colors ${
            selectedLevel === level
              ? 'border-primary bg-primary text-primary-foreground'
              : 'border-border bg-card text-foreground hover:bg-muted'
          }`}
        >
          {level === 'Semua' ? 'Semua Tingkat' : level}
        </button>
      {/each}
    </div>

    {#if filtered.length > 0}
      <div class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {#each filtered as item}
          <Card class="overflow-hidden">
            <SmartImage
              src={item.image_url}
              alt={item.title}
              aspectClass="aspect-[4/3]"
              fallbackLabel="[Foto Prestasi · 4:3]"
              class="rounded-none border-0 border-b border-border"
            />
            <CardContent class="space-y-2.5 p-5">
              <div class="flex flex-wrap items-center gap-1.5">
                <Badge variant="accent">{item.rank_badge}</Badge>
                <Badge variant="secondary">{item.level}</Badge>
                <Badge variant="outline">{item.category}</Badge>
              </div>
              <h2 class="font-display text-lg font-bold leading-snug text-foreground">
                {item.title}
              </h2>
              {#if item.student_or_team}
                <p class="text-xs font-semibold text-primary">{item.student_or_team}</p>
              {/if}
              {#if item.description}
                <p class="text-sm leading-relaxed text-muted-foreground">{item.description}</p>
              {/if}
              <p class="text-xs text-muted-foreground tabular-nums">
                {formatDateID(item.achieved_at)}
              </p>
            </CardContent>
          </Card>
        {/each}
      </div>
    {:else}
      <EmptyState
        variant="empty"
        title="Belum ada prestasi pada tingkat ini"
        description={selectedLevel !== 'Semua'
          ? 'Pilih Semua Tingkat untuk melihat seluruh data prestasi.'
          : 'Data prestasi siswa akan tampil setelah ditambahkan di Panel Admin.'}
        actionLabel={selectedLevel !== 'Semua' ? 'Semua Tingkat' : undefined}
        onAction={selectedLevel !== 'Semua'
          ? () => {
              selectedLevel = 'Semua';
            }
          : undefined}
      />
    {/if}
  </div>
</section>
