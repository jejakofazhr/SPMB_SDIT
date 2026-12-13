<script lang="ts">
  import { ArrowLeft, CalendarDays } from '@lucide/svelte';
  import { SmartImage } from '#lib/components/shared';
  import { Badge } from '#lib/components/ui/badge';
  import { Card, CardContent } from '#lib/components/ui/card';
  import { formatDateID } from '#lib/utils/format';
  import type { PageData } from './$types';

  interface Props {
    data: PageData;
  }

  let { data }: Props = $props();
  const post = $derived(data.post);
  const paragraphs = $derived(
    post.content
      .split(/\r?\n\r?\n/)
      .map((part) => part.trim())
      .filter(Boolean)
  );
</script>

<svelte:head>
  <title>{post.title} | {data.settings.schoolName}</title>
  <meta name="description" content={post.excerpt || post.title} />
  <meta property="og:title" content={post.title} />
  <meta property="og:description" content={post.excerpt || post.title} />
  <meta property="og:type" content="article" />
  {#if post.cover_image_url}
    <meta property="og:image" content={post.cover_image_url} />
  {/if}
</svelte:head>

<article class="bg-background py-10 lg:py-14">
  <div class="mx-auto max-w-4xl space-y-8 px-4 sm:px-6 lg:px-8">
    <div class="space-y-4">
      <a
        href="/berita"
        class="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
      >
        <ArrowLeft class="size-4" strokeWidth={1.75} aria-hidden="true" />
        Kembali ke Berita & Pengumuman
      </a>

      <div class="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
        <Badge variant="secondary">{post.category}</Badge>
        {#if post.published_at}
          <span class="inline-flex items-center gap-1.5 tabular-nums">
            <CalendarDays class="size-3.5" strokeWidth={1.75} aria-hidden="true" />
            {formatDateID(post.published_at)}
          </span>
        {/if}
      </div>

      <h1 class="font-display text-3xl font-extrabold leading-tight tracking-tight text-foreground sm:text-4xl">
        {post.title}
      </h1>

      {#if post.excerpt}
        <p class="text-base leading-relaxed text-muted-foreground">{post.excerpt}</p>
      {/if}
    </div>

    <SmartImage
      src={post.cover_image_url}
      alt={post.title}
      width={1200}
      height={675}
      aspectClass="aspect-video"
      priority="high"
      fallbackLabel="[Foto Utama Berita · 16:9]"
    />

    <div class="space-y-4 text-[15px] leading-relaxed text-foreground">
      {#each paragraphs as para}
        <p class="whitespace-pre-line">{para}</p>
      {/each}
    </div>

    {#if data.related.length > 0}
      <section class="border-t border-border pt-10">
        <h2 class="mb-5 font-display text-xl font-bold text-foreground">Artikel Terkait Lainnya</h2>
        <div class="grid gap-5 sm:grid-cols-3">
          {#each data.related as rel}
            <Card class="overflow-hidden">
              <a href={`/berita/${rel.slug}`} class="block">
                <SmartImage
                  src={rel.cover_image_url}
                  alt={rel.title}
                  aspectClass="aspect-[4/3]"
                  fallbackLabel="[Berita · 4:3]"
                  class="rounded-none border-0 border-b border-border"
                />
              </a>
              <CardContent class="space-y-1.5 p-4">
                <p class="text-[11px] font-semibold text-primary">{rel.category}</p>
                <h3 class="font-display text-sm font-bold leading-snug text-foreground">
                  <a href={`/berita/${rel.slug}`} class="hover:text-primary hover:underline">
                    {rel.title}
                  </a>
                </h3>
              </CardContent>
            </Card>
          {/each}
        </div>
      </section>
    {/if}
  </div>
</article>
