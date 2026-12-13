<script lang="ts">
  import { Dialog } from 'bits-ui';
  import { X } from '@lucide/svelte';
  import { reveal } from '#lib/actions/reveal';
  import { EmptyState, LiteYouTube, SectionHeader, SmartImage } from '#lib/components/shared';
  import { Badge } from '#lib/components/ui/badge';
  import { Card, CardContent } from '#lib/components/ui/card';
  import { Tabs, TabsContent, TabsList, TabsTrigger } from '#lib/components/ui/tabs';
  import type { MediaGallery } from '#lib/types/database.types';
  import { formatDateID } from '#lib/utils/format';
  import { extractYouTubeVideoId } from '#lib/utils/slug';
  import type { PageData } from './$types';

  interface Props {
    data: PageData;
  }

  let { data }: Props = $props();
  let activeTab = $state('photo');
  let lightboxItem = $state<MediaGallery | null>(null);
  let lightboxOpen = $state(false);

  const photos = $derived(data.galleries.filter((item) => item.type === 'photo'));
  const videos = $derived(data.galleries.filter((item) => item.type === 'video'));

  function openLightbox(item: MediaGallery) {
    lightboxItem = item;
    lightboxOpen = true;
  }
</script>

<svelte:head>
  <title>Galeri Foto & Video | {data.settings.schoolName}</title>
  <meta
    name="description"
    content={`Album foto dan dokumentasi video kegiatan ${data.settings.schoolName}.`}
  />
</svelte:head>

<section class="border-b border-border bg-muted/60 py-10 lg:py-14">
  <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
    <nav aria-label="Breadcrumb" class="mb-3 text-xs font-medium text-muted-foreground">
      <a href="/" class="hover:text-primary hover:underline">Beranda</a>
      <span class="mx-1.5">/</span>
      <span class="text-foreground">Galeri Media</span>
    </nav>

    <SectionHeader
      headingLevel="h1"
      title="Galeri Foto & Video Kegiatan"
      subtitle="Dokumentasi kegiatan belajar, upacara, peringatan hari besar, dan aktivitas siswa."
    />
  </div>
</section>

<section class="bg-background py-12 lg:py-16">
  <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
    <Tabs bind:value={activeTab}>
      <TabsList>
        <TabsTrigger value="photo">Album Foto ({photos.length})</TabsTrigger>
        <TabsTrigger value="video">Galeri Video ({videos.length})</TabsTrigger>
      </TabsList>

      <TabsContent value="photo" class="mt-6">
        {#if photos.length > 0}
          <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {#each photos as item, idx}
              <div use:reveal={{ delay: Math.min((idx % 3) * 45, 135) }}>
                <Card class="group h-full overflow-hidden transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-sm">
                  <button
                    type="button"
                    onclick={() => openLightbox(item)}
                    aria-label={`Perbesar foto ${item.title}`}
                    class="block w-full text-left"
                  >
                    <SmartImage
                      src={item.media_url || item.thumbnail_url}
                      alt={item.title}
                      aspectClass="aspect-[4/3]"
                      fallbackLabel="[Foto Kegiatan · 4:3]"
                      zoomOnHover
                      class="rounded-none border-0 border-b border-border"
                    />
                  </button>
                  <CardContent class="space-y-1.5 p-4">
                    <div class="flex items-center justify-between gap-2">
                      <Badge variant="secondary">{item.category}</Badge>
                      {#if item.event_date}
                        <span class="text-xs text-muted-foreground tabular-nums">
                          {formatDateID(item.event_date)}
                        </span>
                      {/if}
                    </div>
                    <h2 class="font-display text-base font-bold text-foreground">{item.title}</h2>
                    {#if item.description}
                      <p class="line-clamp-2 text-xs text-muted-foreground">{item.description}</p>
                    {/if}
                  </CardContent>
                </Card>
              </div>
            {/each}
          </div>
        {:else}
          <EmptyState
            variant="empty"
            title="Belum ada album foto dipublikasikan"
            description="Foto kegiatan sekolah akan tampil di sini setelah ditambahkan di CMS Galeri."
          />
        {/if}
      </TabsContent>

      <TabsContent value="video" class="mt-6">
        {#if videos.length > 0}
          <div class="grid gap-6 md:grid-cols-2">
            {#each videos as video}
              {@const videoSource = video.video_embed_url || video.media_url}
              <Card class="overflow-hidden">
                {#if extractYouTubeVideoId(videoSource)}
                  <LiteYouTube
                    url={videoSource}
                    title={video.title}
                    thumbnailUrl={video.thumbnail_url}
                  />
                {:else}
                  <SmartImage
                    src={video.thumbnail_url}
                    alt={video.title}
                    aspectClass="aspect-video"
                    fallbackLabel="[Video · 16:9]"
                    class="rounded-none border-0"
                  />
                {/if}
                <CardContent class="space-y-1.5 p-5">
                  <div class="flex items-center justify-between gap-2">
                    <Badge variant="secondary">{video.category}</Badge>
                    {#if video.event_date}
                      <span class="text-xs text-muted-foreground tabular-nums">
                        {formatDateID(video.event_date)}
                      </span>
                    {/if}
                  </div>
                  <h2 class="font-display text-base font-bold text-foreground">{video.title}</h2>
                  {#if video.description}
                    <p class="text-sm text-muted-foreground">{video.description}</p>
                  {/if}
                </CardContent>
              </Card>
            {/each}
          </div>
        {:else}
          <EmptyState
            variant="empty"
            title="Belum ada video kegiatan"
            description="Tautan video YouTube kegiatan sekolah dapat ditambahkan melalui menu Galeri di Panel Admin."
          />
        {/if}
      </TabsContent>
    </Tabs>
  </div>
</section>

<Dialog.Root bind:open={lightboxOpen}>
  <Dialog.Portal>
    <Dialog.Overlay class="fixed inset-0 z-50 bg-[#022c22]/80 backdrop-blur-[2px]" />
    <Dialog.Content
      class="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-3xl -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-2xl border border-border bg-card shadow-xl focus-visible:outline-none"
    >
      {#if lightboxItem}
        <div class="flex items-center justify-between border-b border-border px-5 py-3.5">
          <Dialog.Title class="font-display text-base font-bold text-foreground">
            {lightboxItem.title}
          </Dialog.Title>
          <Dialog.Close
            aria-label="Tutup pratinjau foto"
            class="inline-flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X class="size-4" strokeWidth={1.75} aria-hidden="true" />
          </Dialog.Close>
        </div>
        <div class="bg-muted p-4">
          <SmartImage
            src={lightboxItem.media_url || lightboxItem.thumbnail_url}
            alt={lightboxItem.title}
            width={1200}
            height={800}
            aspectClass="aspect-[3/2]"
            fallbackLabel="[Foto Kegiatan]"
          />
          {#if lightboxItem.description}
            <p class="mt-3 text-sm text-muted-foreground">{lightboxItem.description}</p>
          {/if}
        </div>
      {/if}
    </Dialog.Content>
  </Dialog.Portal>
</Dialog.Root>
