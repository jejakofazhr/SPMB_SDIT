<script lang="ts">
  import { Download, FileText, Search } from '@lucide/svelte';
  import { EmptyState, SectionHeader } from '#lib/components/shared';
  import { Badge } from '#lib/components/ui/badge';
  import { Button } from '#lib/components/ui/button';
  import { Card } from '#lib/components/ui/card';
  import { Input } from '#lib/components/ui/input';
  import type { DownloadCategory } from '#lib/types/database.types';
  import { formatDateID, formatFileSize } from '#lib/utils/format';
  import type { PageData } from './$types';

  interface Props {
    data: PageData;
  }

  let { data }: Props = $props();

  let searchQuery = $state('');
  let categoryFilter = $state<'all' | DownloadCategory>('all');

  const categoryLabels: Record<DownloadCategory, string> = {
    spmb: 'SPMB & Brosur',
    akademik: 'Kalender Akademik',
    edaran: 'Surat Edaran'
  };

  const categoryOptions: Array<{ value: 'all' | DownloadCategory; label: string }> = [
    { value: 'all', label: 'Semua Dokumen' },
    { value: 'spmb', label: 'SPMB & Brosur' },
    { value: 'akademik', label: 'Kalender Akademik' },
    { value: 'edaran', label: 'Surat Edaran' }
  ];

  const filteredDownloads = $derived(
    data.downloads.filter((item) => {
      const matchesCat = categoryFilter === 'all' || item.category === categoryFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.file_name.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    })
  );
</script>

<svelte:head>
  <title>Pusat Unduhan Resmi | {data.settings.schoolName}</title>
  <meta
    name="description"
    content={`Unduh brosur SPMB, kalender akademik, dan surat edaran resmi ${data.settings.schoolName} berformat PDF.`}
  />
</svelte:head>

<section class="border-b border-border bg-muted/60 py-10 lg:py-14">
  <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
    <nav aria-label="Breadcrumb" class="mb-3 text-xs font-medium text-muted-foreground">
      <a href="/" class="hover:text-primary hover:underline">Beranda</a>
      <span class="mx-1.5">/</span>
      <span class="text-foreground">Pusat Unduhan</span>
    </nav>

    <SectionHeader
      headingLevel="h1"
      title="Pusat Unduhan & Dokumen Resmi"
      subtitle={`Unduh langsung brosur SPMB, kalender akademik, dan surat edaran resmi ${data.settings.schoolName} dalam format PDF.`}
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
        <label for="download-search" class="sr-only">Cari dokumen resmi</label>
        <Input
          id="download-search"
          type="search"
          bind:value={searchQuery}
          placeholder="Cari brosur, kalender, atau surat edaran..."
          class="pl-10"
        />
      </div>

      <div class="flex flex-wrap gap-2" role="group" aria-label="Filter kategori dokumen">
        {#each categoryOptions as option}
          <button
            type="button"
            aria-pressed={categoryFilter === option.value}
            onclick={() => {
              categoryFilter = option.value;
            }}
            class={`min-h-10 rounded-full border px-4 text-xs font-semibold transition-colors ${
              categoryFilter === option.value
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-card text-foreground hover:bg-muted'
            }`}
          >
            {option.label}
          </button>
        {/each}
      </div>
    </div>

    {#if filteredDownloads.length > 0}
      <div class="space-y-3.5">
        {#each filteredDownloads as doc}
          {@const isSpmb = doc.category === 'spmb'}
          <Card
            class={`p-5 transition-colors ${
              isSpmb ? 'border-emerald-200 bg-secondary/35' : 'bg-card'
            }`}
          >
            <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div class="flex items-start gap-4">
                <div
                  class={`flex size-12 shrink-0 items-center justify-center rounded-xl border font-display text-xs font-bold ${
                    isSpmb
                      ? 'border-primary bg-primary text-white'
                      : 'border-border bg-muted text-primary'
                  }`}
                >
                  <FileText class="size-5" strokeWidth={1.75} aria-hidden="true" />
                </div>
                <div class="min-w-0 space-y-1">
                  <div class="flex flex-wrap items-center gap-2">
                    <Badge variant={isSpmb ? 'secondary' : 'outline'}>
                      {categoryLabels[doc.category]}
                    </Badge>
                    <span class="text-xs text-muted-foreground tabular-nums">
                      PDF · {formatFileSize(doc.file_size_bytes)} · Diperbarui {formatDateID(doc.published_at)}
                    </span>
                  </div>
                  <h2 class="font-display text-base font-bold text-foreground sm:text-lg">
                    {doc.title}
                  </h2>
                  <p class="truncate text-xs text-muted-foreground">{doc.file_name}</p>
                </div>
              </div>

              <div class="shrink-0">
                <Button
                  href={doc.file_url}
                  target="_blank"
                  rel="noreferrer"
                  variant={isSpmb ? 'default' : 'outline'}
                  class="w-full sm:w-auto"
                >
                  <Download class="size-4" strokeWidth={1.75} aria-hidden="true" />
                  Unduh PDF
                </Button>
              </div>
            </div>
          </Card>
        {/each}
      </div>
    {:else}
      <EmptyState
        variant="empty"
        title="Belum ada dokumen publik pada kategori ini"
        description={searchQuery || categoryFilter !== 'all'
          ? 'Coba bersihkan pencarian atau lihat seluruh kategori dokumen.'
          : 'Brosur SPMB, kalender akademik, dan surat edaran akan muncul di sini setelah diunggah melalui Pusat Unduhan Admin.'}
        actionLabel={searchQuery || categoryFilter !== 'all' ? 'Lihat Semua Dokumen' : undefined}
        onAction={searchQuery || categoryFilter !== 'all'
          ? () => {
              searchQuery = '';
              categoryFilter = 'all';
            }
          : undefined}
      />
    {/if}
  </div>
</section>
