<script lang="ts">
  import { enhance } from '$app/forms';
  import { invalidateAll } from '$app/navigation';
  import { Check, Copy, Pencil, Trash2 } from '@lucide/svelte';
  import {
    EmptyState,
    MediaUploader,
    SectionHeader,
    SmartImage,
    StatusBadge
  } from '#lib/components/shared';
  import { Alert } from '#lib/components/ui/alert';
  import { Badge } from '#lib/components/ui/badge';
  import { Button } from '#lib/components/ui/button';
  import { Card, CardContent, CardHeader, CardTitle } from '#lib/components/ui/card';
  import { Input } from '#lib/components/ui/input';
  import { Label } from '#lib/components/ui/label';
  import { Tabs, TabsContent, TabsList, TabsTrigger } from '#lib/components/ui/tabs';
  import { Textarea } from '#lib/components/ui/textarea';
  import type { GalleryType, MediaGallery } from '#lib/types/database.types';
  import { formatFileSize } from '#lib/utils/format';
  import type { ActionData, PageData } from './$types';

  interface Props {
    data: PageData;
    form: ActionData;
  }

  let { data, form }: Props = $props();
  let activeTab = $state('galeri');
  let editing = $state<MediaGallery | null>(null);
  let galleryType = $state<GalleryType>('photo');
  let mediaUrl = $state('');
  let videoEmbedUrl = $state('');
  let copiedUrl = $state<string | null>(null);

  function startEdit(item: MediaGallery) {
    editing = item;
    galleryType = item.type;
    mediaUrl = item.media_url ?? '';
    videoEmbedUrl = item.video_embed_url ?? '';
  }

  function resetForm() {
    editing = null;
    galleryType = 'photo';
    mediaUrl = '';
    videoEmbedUrl = '';
  }

  async function copyAssetUrl(url: string) {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(url);
      }
      copiedUrl = url;
      setTimeout(() => {
        if (copiedUrl === url) copiedUrl = null;
      }, 1800);
    } catch {
      copiedUrl = url;
    }
  }
</script>

<svelte:head>
  <title>Galeri & Media Library | Admin CMS</title>
</svelte:head>

<div class="mx-auto max-w-6xl space-y-6">
  <SectionHeader
    eyebrow="CMS Profil & Publikasi"
    headingLevel="h1"
    title="Galeri Kegiatan & Media Library"
    subtitle="Kelola album foto, tautan video YouTube, dan pustaka berkas cms-public yang dapat digunakan ulang lintas modul."
    actionLabel="Lihat /galeri"
    actionHref="/galeri"
  />

  {#if form?.success}
    <Alert variant="success" title="Berhasil">{form.success}</Alert>
  {/if}
  {#if form?.error}
    <Alert variant="destructive" title="Gagal">{form.error}</Alert>
  {/if}

  <Tabs bind:value={activeTab}>
    <TabsList>
      <TabsTrigger value="galeri">Galeri Foto & Video ({data.galleries.length})</TabsTrigger>
      <TabsTrigger value="library">Media Library ({data.assets.length})</TabsTrigger>
    </TabsList>

    <TabsContent value="galeri" class="mt-6">
      <div class="grid gap-6 lg:grid-cols-[420px_1fr]">
        <Card class="h-fit">
          <CardHeader>
            <CardTitle>{editing ? 'Sunting Item Galeri' : 'Tambah Foto / Video Baru'}</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              method="POST"
              action="?/saveGallery"
              use:enhance={() => {
                return async ({ result, update }) => {
                  await update();
                  if (result.type === 'success') resetForm();
                };
              }}
              class="space-y-4"
            >
              <input type="hidden" name="id" value={editing?.id ?? ''} />
              <div class="space-y-1.5">
                <Label for="gal-title">Judul Dokumentasi</Label>
                <Input id="gal-title" name="title" value={editing?.title ?? ''} required />
              </div>
              <div class="grid gap-3 sm:grid-cols-2">
                <div class="space-y-1.5">
                  <Label for="gal-type">Tipe Media</Label>
                  <select
                    id="gal-type"
                    name="type"
                    bind:value={galleryType}
                    class="flex min-h-11 w-full rounded-lg border border-input bg-background px-3 text-sm"
                  >
                    <option value="photo">Foto</option>
                    <option value="video">Video YouTube</option>
                  </select>
                </div>
                <div class="space-y-1.5">
                  <Label for="gal-cat">Kategori / Album</Label>
                  <Input id="gal-cat" name="category" value={editing?.category ?? 'Kegiatan'} required />
                </div>
              </div>

              {#if galleryType === 'photo'}
                <div class="space-y-2">
                  <Label for="gal-media">URL Foto</Label>
                  <Input id="gal-media" name="media_url" bind:value={mediaUrl} />
                  <MediaUploader
                    folder="gallery"
                    label="Unggah Foto Galeri"
                    currentUrl={mediaUrl}
                    onUploaded={(info) => {
                      mediaUrl = info.publicUrl;
                    }}
                  />
                </div>
              {:else}
                <div class="space-y-1.5">
                  <Label for="gal-video">Tautan Video YouTube</Label>
                  <Input
                    id="gal-video"
                    name="video_embed_url"
                    bind:value={videoEmbedUrl}
                    placeholder="https://www.youtube.com/watch?v=..."
                  />
                </div>
              {/if}

              <div class="grid gap-3 sm:grid-cols-2">
                <div class="space-y-1.5">
                  <Label for="gal-date">Tanggal Kegiatan</Label>
                  <Input
                    id="gal-date"
                    name="event_date"
                    type="date"
                    value={editing?.event_date ?? new Date().toISOString().slice(0, 10)}
                  />
                </div>
                <div class="space-y-1.5">
                  <Label for="gal-status">Status</Label>
                  <select
                    id="gal-status"
                    name="status"
                    value={editing?.status ?? 'published'}
                    class="flex min-h-11 w-full rounded-lg border border-input bg-background px-3 text-sm"
                  >
                    <option value="published">Dipublikasikan</option>
                    <option value="draft">Draf</option>
                    <option value="archived">Diarsipkan</option>
                  </select>
                </div>
              </div>

              <div class="space-y-1.5">
                <Label for="gal-desc">Keterangan</Label>
                <Textarea id="gal-desc" name="description" value={editing?.description ?? ''} rows={2} />
              </div>

              <div class="flex gap-2">
                <Button type="submit">{editing ? 'Perbarui' : 'Simpan Galeri'}</Button>
                {#if editing}
                  <Button type="button" variant="outline" onclick={resetForm}>Batal</Button>
                {/if}
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Daftar Item Galeri</CardTitle></CardHeader>
          <CardContent class="space-y-3">
            {#if data.galleries.length > 0}
              {#each data.galleries as item}
                <div class="flex items-start justify-between gap-3 rounded-xl border border-border p-3.5">
                  <div class="min-w-0 space-y-1">
                    <div class="flex flex-wrap items-center gap-1.5">
                      <Badge variant={item.type === 'photo' ? 'secondary' : 'accent'}>
                        {item.type === 'photo' ? 'Foto' : 'Video'}
                      </Badge>
                      <StatusBadge status={item.status} showDot={false} />
                    </div>
                    <p class="font-display text-sm font-bold text-foreground">{item.title}</p>
                    <p class="text-xs text-muted-foreground">{item.category}</p>
                  </div>
                  <div class="flex shrink-0 gap-1.5">
                    <Button type="button" variant="outline" size="sm" onclick={() => startEdit(item)} aria-label={`Sunting ${item.title}`}>
                      <Pencil class="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                    </Button>
                    <form method="POST" action="?/deleteGallery" use:enhance>
                      <input type="hidden" name="id" value={item.id} />
                      <Button type="submit" variant="destructive" size="sm" aria-label={`Hapus ${item.title}`}>
                        <Trash2 class="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                      </Button>
                    </form>
                  </div>
                </div>
              {/each}
            {:else}
              <EmptyState variant="empty" title="Belum ada item galeri" />
            {/if}
          </CardContent>
        </Card>
      </div>
    </TabsContent>

    <TabsContent value="library" class="mt-6 space-y-6">
      <MediaUploader
        folder="library"
        accept="image/jpeg,image/png,image/webp,image/svg+xml,application/pdf"
        label="Unggah Aset Baru ke Media Library (cms-public)"
        helperText="Salin URL berkas setelah diunggah untuk dipakai ulang di Berita, Profil, atau Hero."
        onUploaded={async () => {
          await invalidateAll();
        }}
      />

      {#if data.assets.length > 0}
        <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {#each data.assets as asset}
            <Card class="overflow-hidden">
              {#if asset.mime_type.startsWith('image/')}
                <SmartImage
                  src={asset.public_url}
                  alt={asset.alt_text || asset.file_name}
                  aspectClass="aspect-[4/3]"
                  fallbackLabel="[Media]"
                  class="rounded-none border-0 border-b border-border"
                />
              {:else}
                <div class="flex aspect-[4/3] items-center justify-center border-b border-border bg-secondary text-xs font-bold text-primary">
                  PDF · {formatFileSize(asset.file_size)}
                </div>
              {/if}
              <CardContent class="space-y-2.5 p-3.5">
                <p class="truncate text-xs font-semibold text-foreground">{asset.file_name}</p>
                <p class="text-[11px] text-muted-foreground tabular-nums">
                  {formatFileSize(asset.file_size)}
                </p>
                <div class="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    class="flex-1"
                    onclick={() => copyAssetUrl(asset.public_url)}
                  >
                    {#if copiedUrl === asset.public_url}
                      <Check class="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                      Tersalin
                    {:else}
                      <Copy class="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                      Salin URL
                    {/if}
                  </Button>
                  <form method="POST" action="?/deleteAsset" use:enhance>
                    <input type="hidden" name="storage_path" value={asset.storage_path} />
                    <Button type="submit" variant="destructive" size="sm" aria-label={`Hapus berkas ${asset.file_name}`}>
                      <Trash2 class="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                    </Button>
                  </form>
                </div>
              </CardContent>
            </Card>
          {/each}
        </div>
      {:else}
        <EmptyState
          variant="empty"
          title="Media Library masih kosong"
          description="Berkas gambar dan PDF yang diunggah lewat modul CMS otomatis tercatat di sini."
        />
      {/if}
    </TabsContent>
  </Tabs>
</div>
