<script lang="ts">
  import { enhance } from '$app/forms';
  import { ExternalLink, Pencil, Trash2 } from '@lucide/svelte';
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
  import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card';
  import { Input } from '#lib/components/ui/input';
  import { Label } from '#lib/components/ui/label';
  import { Textarea } from '#lib/components/ui/textarea';
  import type { Post } from '#lib/types/database.types';
  import { formatDateID } from '#lib/utils/format';
  import type { ActionData, PageData } from './$types';

  interface Props {
    data: PageData;
    form: ActionData;
  }

  let { data, form }: Props = $props();

  let editing = $state<Post | null>(null);
  let title = $state('');
  let category = $state('Berita');
  let excerpt = $state('');
  let coverImageUrl = $state('');

  function startEdit(post: Post) {
    editing = post;
    title = post.title;
    category = post.category;
    excerpt = post.excerpt ?? '';
    coverImageUrl = post.cover_image_url ?? '';
  }

  function resetForm() {
    editing = null;
    title = '';
    category = 'Berita';
    excerpt = '';
    coverImageUrl = '';
  }
</script>

<svelte:head>
  <title>Manajemen Berita & Pengumuman | Admin CMS</title>
</svelte:head>

<div class="mx-auto max-w-6xl space-y-6">
  <SectionHeader
    eyebrow="CMS Profil & Publikasi"
    headingLevel="h1"
    title="Berita & Pengumuman Sekolah"
    subtitle="Tulis artikel baru, pratinjau kartu secara langsung, dan kelola status publikasi."
    actionLabel="Lihat /berita"
    actionHref="/berita"
  />

  {#if form?.success}
    <Alert variant="success" title="Berhasil">{form.success}</Alert>
  {/if}
  {#if form?.error}
    <Alert variant="destructive" title="Gagal">{form.error}</Alert>
  {/if}

  <div class="grid gap-6 xl:grid-cols-[1.2fr_1fr]">
    <Card>
      <CardHeader>
        <CardTitle>{editing ? 'Sunting Artikel Berita' : 'Tulis Berita / Pengumuman Baru'}</CardTitle>
        <CardDescription>Slug URL dibuat otomatis dari judul jika dikosongkan.</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          method="POST"
          action="?/save"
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
            <Label for="post-title">Judul Berita</Label>
            <Input id="post-title" name="title" bind:value={title} required />
          </div>

          <div class="grid gap-3 sm:grid-cols-3">
            <div class="space-y-1.5">
              <Label for="post-slug">Slug URL (Opsional)</Label>
              <Input id="post-slug" name="slug" value={editing?.slug ?? ''} placeholder="otomatis-dari-judul" />
            </div>
            <div class="space-y-1.5">
              <Label for="post-cat">Kategori</Label>
              <Input id="post-cat" name="category" bind:value={category} required />
            </div>
            <div class="space-y-1.5">
              <Label for="post-status">Status</Label>
              <select
                id="post-status"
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
            <Label for="post-excerpt">Ringkasan Singkat (Excerpt)</Label>
            <Textarea id="post-excerpt" name="excerpt" bind:value={excerpt} rows={2} />
          </div>

          <div class="space-y-2">
            <Label for="post-cover">URL Gambar Sampul (4:3)</Label>
            <Input id="post-cover" name="cover_image_url" bind:value={coverImageUrl} />
            <MediaUploader
              folder="posts"
              label="Unggah Sampul Berita"
              currentUrl={coverImageUrl}
              onUploaded={(info) => {
                coverImageUrl = info.publicUrl;
              }}
            />
          </div>

          <div class="space-y-1.5">
            <Label for="post-content">Isi Artikel (Pisahkan paragraf dengan baris kosong)</Label>
            <Textarea
              id="post-content"
              name="content"
              value={editing?.content ?? ''}
              rows={7}
              required
            />
          </div>

          <div class="flex flex-wrap gap-2">
            <Button type="submit">{editing ? 'Perbarui Berita' : 'Simpan Berita'}</Button>
            {#if editing}
              <Button type="button" variant="outline" onclick={resetForm}>Batal</Button>
            {/if}
          </div>
        </form>
      </CardContent>
    </Card>

    <div class="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Pratinjau Kartu Berita</CardTitle>
        </CardHeader>
        <CardContent>
          <div class="overflow-hidden rounded-xl border border-border bg-card">
            <SmartImage
              src={coverImageUrl}
              alt={title || 'Pratinjau sampul berita'}
              aspectClass="aspect-[4/3]"
              fallbackLabel="[Foto Berita · 4:3]"
              class="rounded-none border-0 border-b border-border"
            />
            <div class="space-y-2 p-4">
              <Badge variant="secondary">{category || 'Berita'}</Badge>
              <p class="font-display text-base font-bold text-foreground">
                {title || 'Judul artikel akan tampil di sini'}
              </p>
              <p class="line-clamp-2 text-xs text-muted-foreground">
                {excerpt || 'Ringkasan singkat artikel tampil pada kartu beranda dan arsip berita.'}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Daftar Artikel ({data.posts.length})</CardTitle>
        </CardHeader>
        <CardContent class="space-y-3">
          {#if data.posts.length > 0}
            {#each data.posts as post}
              <div class="flex items-start justify-between gap-3 rounded-xl border border-border p-3.5">
                <div class="min-w-0 space-y-1">
                  <div class="flex flex-wrap items-center gap-2">
                    <StatusBadge status={post.status} showDot={false} />
                    <span class="text-xs text-muted-foreground">{post.category}</span>
                  </div>
                  <p class="font-display text-sm font-bold text-foreground">{post.title}</p>
                  <p class="text-[11px] text-muted-foreground tabular-nums">
                    /{post.slug} · {formatDateID(post.published_at ?? post.created_at)}
                  </p>
                </div>
                <div class="flex shrink-0 items-center gap-1">
                  {#if post.status === 'published'}
                    <Button href={`/berita/${post.slug}`} target="_blank" rel="noreferrer" variant="ghost" size="sm" aria-label={`Buka artikel ${post.title}`}>
                      <ExternalLink class="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                    </Button>
                  {/if}
                  <Button type="button" variant="outline" size="sm" onclick={() => startEdit(post)} aria-label={`Sunting ${post.title}`}>
                    <Pencil class="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                  </Button>
                  <form method="POST" action="?/delete" use:enhance>
                    <input type="hidden" name="id" value={post.id} />
                    <Button type="submit" variant="destructive" size="sm" aria-label={`Hapus ${post.title}`}>
                      <Trash2 class="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                    </Button>
                  </form>
                </div>
              </div>
            {/each}
          {:else}
            <EmptyState variant="empty" title="Belum ada berita" />
          {/if}
        </CardContent>
      </Card>
    </div>
  </div>
</div>
