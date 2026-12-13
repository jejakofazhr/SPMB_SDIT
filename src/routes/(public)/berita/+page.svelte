<script lang="ts">
  import { Search } from '@lucide/svelte';
  import { EmptyState, SectionHeader, SmartImage } from '#lib/components/shared';
  import { Badge } from '#lib/components/ui/badge';
  import { Button } from '#lib/components/ui/button';
  import { Card, CardContent } from '#lib/components/ui/card';
  import { Input } from '#lib/components/ui/input';
  import { formatDateID } from '#lib/utils/format';
  import type { PageData } from './$types';

  interface Props {
    data: PageData;
  }

  let { data }: Props = $props();

  function buildUrl(params: { q?: string; category?: string; page?: number }): string {
    const search = new URLSearchParams();
    const nextQ = params.q ?? data.q;
    const nextCat = params.category ?? data.category;
    const nextPage = params.page ?? 1;
    if (nextQ) search.set('q', nextQ);
    if (nextCat && nextCat !== 'all') search.set('category', nextCat);
    if (nextPage > 1) search.set('page', String(nextPage));
    const qs = search.toString();
    return qs ? `/berita?${qs}` : '/berita';
  }
</script>

<svelte:head>
  <title>Berita & Pengumuman | {data.settings.schoolName}</title>
  <meta
    name="description"
    content={`Kabar kegiatan, artikel pendidikan, dan pengumuman resmi ${data.settings.schoolName}.`}
  />
</svelte:head>

<section class="border-b border-border bg-muted/60 py-10 lg:py-14">
  <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
    <nav aria-label="Breadcrumb" class="mb-3 text-xs font-medium text-muted-foreground">
      <a href="/" class="hover:text-primary hover:underline">Beranda</a>
      <span class="mx-1.5">/</span>
      <span class="text-foreground">Berita & Pengumuman</span>
    </nav>

    <SectionHeader
      headingLevel="h1"
      title="Berita & Pengumuman Sekolah"
      subtitle="Dokumentasi kegiatan pembelajaran, prestasi siswa, dan informasi resmi bagi orang tua."
    />
  </div>
</section>

<section class="bg-background py-12 lg:py-16">
  <div class="mx-auto max-w-7xl space-y-8 px-4 sm:px-6 lg:px-8">
    <div class="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
      <form method="GET" action="/berita" class="flex w-full gap-2 lg:max-w-md">
        {#if data.category !== 'all'}
          <input type="hidden" name="category" value={data.category} />
        {/if}
        <div class="relative flex-1">
          <Search
            class="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <label for="berita-search" class="sr-only">Cari berita sekolah</label>
          <Input
            id="berita-search"
            name="q"
            type="search"
            value={data.q}
            placeholder="Cari judul berita atau pengumuman..."
            class="pl-10"
          />
        </div>
        <Button type="submit" variant="default">Cari</Button>
      </form>

      <div class="flex flex-wrap gap-2">
        <a
          href={buildUrl({ category: 'all', page: 1 })}
          class={`inline-flex min-h-10 items-center rounded-full border px-4 text-xs font-semibold transition-colors ${
            data.category === 'all'
              ? 'border-primary bg-primary text-primary-foreground'
              : 'border-border bg-card text-foreground hover:bg-muted'
          }`}
        >
          Semua Kategori
        </a>
        {#each data.categories as cat}
          <a
            href={buildUrl({ category: cat, page: 1 })}
            class={`inline-flex min-h-10 items-center rounded-full border px-4 text-xs font-semibold transition-colors ${
              data.category === cat
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-card text-foreground hover:bg-muted'
            }`}
          >
            {cat}
          </a>
        {/each}
      </div>
    </div>

    {#if data.posts.length > 0}
      <div class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {#each data.posts as post}
          <Card class="flex flex-col overflow-hidden transition-colors hover:border-primary/50">
            <a href={`/berita/${post.slug}`} class="block">
              <SmartImage
                src={post.cover_image_url}
                alt={post.title}
                aspectClass="aspect-[4/3]"
                fallbackLabel="[Foto Berita · 4:3]"
                class="rounded-none border-0 border-b border-border"
              />
            </a>
            <CardContent class="flex flex-1 flex-col gap-2.5 p-5">
              <div class="flex items-center justify-between gap-2 text-xs">
                <Badge variant="secondary">{post.category}</Badge>
                {#if post.published_at}
                  <span class="text-muted-foreground tabular-nums">
                    {formatDateID(post.published_at)}
                  </span>
                {/if}
              </div>
              <h2 class="font-display text-lg font-bold leading-snug text-foreground">
                <a href={`/berita/${post.slug}`} class="hover:text-primary hover:underline">
                  {post.title}
                </a>
              </h2>
              {#if post.excerpt}
                <p class="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                  {post.excerpt}
                </p>
              {/if}
              <div class="mt-auto pt-2">
                <a
                  href={`/berita/${post.slug}`}
                  class="text-xs font-semibold text-primary underline-offset-4 hover:underline"
                >
                  Baca selengkapnya
                </a>
              </div>
            </CardContent>
          </Card>
        {/each}
      </div>

      {#if data.totalPages > 1}
        <nav aria-label="Paginasi berita" class="flex items-center justify-center gap-2 pt-4">
          <Button
            href={buildUrl({ page: Math.max(1, data.pageNum - 1) })}
            variant="outline"
            size="sm"
            disabled={data.pageNum <= 1}
          >
            Sebelumnya
          </Button>
          <span class="px-3 text-xs font-semibold text-muted-foreground tabular-nums">
            Halaman {data.pageNum} dari {data.totalPages}
          </span>
          <Button
            href={buildUrl({ page: Math.min(data.totalPages, data.pageNum + 1) })}
            variant="outline"
            size="sm"
            disabled={data.pageNum >= data.totalPages}
          >
            Berikutnya
          </Button>
        </nav>
      {/if}
    {:else}
      <EmptyState
        variant="empty"
        title="Belum ada artikel yang cocok"
        description={data.q || data.category !== 'all'
          ? 'Coba ubah kata kunci atau pilih kategori lain.'
          : 'Berita dan pengumuman akan tampil di sini setelah dipublikasikan melalui CMS Berita.'}
        actionLabel={data.q || data.category !== 'all' ? 'Lihat Semua Berita' : undefined}
        actionHref={data.q || data.category !== 'all' ? '/berita' : undefined}
      />
    {/if}
  </div>
</section>
