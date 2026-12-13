<script lang="ts">
  import { enhance } from '$app/forms';
  import { ExternalLink, FileText, Pencil, Trash2 } from '@lucide/svelte';
  import { EmptyState, MediaUploader, SectionHeader } from '#lib/components/shared';
  import { Alert } from '#lib/components/ui/alert';
  import { Badge } from '#lib/components/ui/badge';
  import { Button } from '#lib/components/ui/button';
  import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card';
  import { Input } from '#lib/components/ui/input';
  import { Label } from '#lib/components/ui/label';
  import type { DownloadCategory, PublicDownload } from '#lib/types/database.types';
  import { formatDateID, formatFileSize } from '#lib/utils/format';
  import type { ActionData, PageData } from './$types';

  interface Props {
    data: PageData;
    form: ActionData;
  }

  let { data, form }: Props = $props();

  let editing = $state<PublicDownload | null>(null);
  let fileUrl = $state('');
  let fileName = $state('');
  let fileSizeBytes = $state(0);

  const catLabels: Record<DownloadCategory, string> = {
    spmb: 'SPMB & Brosur',
    akademik: 'Kalender Akademik',
    edaran: 'Surat Edaran'
  };

  function startEdit(item: PublicDownload) {
    editing = item;
    fileUrl = item.file_url;
    fileName = item.file_name;
    fileSizeBytes = item.file_size_bytes;
  }

  function resetForm() {
    editing = null;
    fileUrl = '';
    fileName = '';
    fileSizeBytes = 0;
  }
</script>

<svelte:head>
  <title>Manajemen Pusat Unduhan PDF | Admin CMS</title>
</svelte:head>

<div class="mx-auto max-w-6xl space-y-6">
  <SectionHeader
    eyebrow="CMS Profil & Publikasi"
    headingLevel="h1"
    title="Pusat Unduhan Dokumen Resmi (PDF)"
    subtitle="Unggah brosur SPMB, kalender akademik, dan surat edaran resmi ke bucket cms-public."
    actionLabel="Lihat /unduhan"
    actionHref="/unduhan"
  />

  {#if form?.success}
    <Alert variant="success" title="Berhasil">{form.success}</Alert>
  {/if}
  {#if form?.error}
    <Alert variant="destructive" title="Gagal">{form.error}</Alert>
  {/if}

  <div class="grid gap-6 lg:grid-cols-[420px_1fr]">
    <Card class="h-fit">
      <CardHeader>
        <CardTitle>{editing ? 'Sunting Dokumen PDF' : 'Tambah Dokumen PDF Baru'}</CardTitle>
        <CardDescription>Berkas PDF maksimal 5 MB disimpan pada bucket publik.</CardDescription>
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
          <input type="hidden" name="file_size_bytes" value={fileSizeBytes} />

          <div class="space-y-1.5">
            <Label for="dl-title">Judul Dokumen</Label>
            <Input
              id="dl-title"
              name="title"
              value={editing?.title ?? ''}
              placeholder="Contoh: Brosur Resmi SPMB Tahun Ajaran Baru"
              required
            />
          </div>

          <div class="space-y-1.5">
            <Label for="dl-cat">Kategori</Label>
            <select
              id="dl-cat"
              name="category"
              value={editing?.category ?? 'spmb'}
              class="flex min-h-11 w-full rounded-lg border border-input bg-background px-3 text-sm"
            >
              <option value="spmb">SPMB & Brosur</option>
              <option value="akademik">Kalender Akademik</option>
              <option value="edaran">Surat Edaran</option>
            </select>
          </div>

          <MediaUploader
            folder="downloads"
            accept="application/pdf"
            label="Unggah Berkas PDF"
            helperText="Khusus format PDF maksimal 5 MB."
            currentUrl={fileUrl}
            currentFileName={fileName}
            onUploaded={(info) => {
              fileUrl = info.publicUrl;
              fileName = info.fileName;
              fileSizeBytes = info.fileSize;
            }}
          />

          <div class="space-y-1.5">
            <Label for="dl-url">URL Berkas PDF</Label>
            <Input id="dl-url" name="file_url" bind:value={fileUrl} required />
          </div>

          <div class="space-y-1.5">
            <Label for="dl-filename">Nama Berkas</Label>
            <Input id="dl-filename" name="file_name" bind:value={fileName} required />
          </div>

          <label class="flex items-center gap-2 text-sm font-medium text-foreground">
            <input type="checkbox" name="is_active" checked={editing ? editing.is_active : true} class="size-4 accent-primary" />
            Aktif untuk diunduh publik
          </label>

          <div class="flex flex-wrap gap-2">
            <Button type="submit">{editing ? 'Perbarui Dokumen' : 'Simpan Dokumen'}</Button>
            {#if editing}
              <Button type="button" variant="outline" onclick={resetForm}>Batal</Button>
            {/if}
          </div>
        </form>
      </CardContent>
    </Card>

    <Card>
      <CardHeader>
        <CardTitle>Daftar Dokumen Publik ({data.downloads.length})</CardTitle>
      </CardHeader>
      <CardContent class="space-y-3">
        {#if data.downloads.length > 0}
          {#each data.downloads as item}
            <div class="flex flex-col gap-3 rounded-xl border border-border p-4 sm:flex-row sm:items-center sm:justify-between">
              <div class="flex items-start gap-3">
                <div class="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                  <FileText class="size-5" strokeWidth={1.75} aria-hidden="true" />
                </div>
                <div class="min-w-0 space-y-1">
                  <div class="flex flex-wrap items-center gap-2">
                    <Badge variant={item.category === 'spmb' ? 'secondary' : 'outline'}>
                      {catLabels[item.category]}
                    </Badge>
                    {#if !item.is_active}
                      <Badge variant="destructive">Nonaktif</Badge>
                    {/if}
                  </div>
                  <p class="font-display text-sm font-bold text-foreground">{item.title}</p>
                  <p class="text-xs text-muted-foreground tabular-nums">
                    {item.file_name} · {formatFileSize(item.file_size_bytes)} · {formatDateID(item.published_at)}
                  </p>
                </div>
              </div>

              <div class="flex shrink-0 items-center gap-1.5">
                <Button href={item.file_url} target="_blank" rel="noreferrer" variant="ghost" size="sm" aria-label={`Buka PDF ${item.title}`}>
                  <ExternalLink class="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                </Button>
                <Button type="button" variant="outline" size="sm" onclick={() => startEdit(item)}>
                  <Pencil class="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                  Ubah
                </Button>
                <form method="POST" action="?/delete" use:enhance>
                  <input type="hidden" name="id" value={item.id} />
                  <Button type="submit" variant="destructive" size="sm" aria-label={`Hapus ${item.title}`}>
                    <Trash2 class="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                  </Button>
                </form>
              </div>
            </div>
          {/each}
        {:else}
          <EmptyState
            variant="empty"
            title="Belum ada dokumen di Pusat Unduhan"
            description="Unggah brosur SPMB atau kalender akademik melalui formulir di samping."
          />
        {/if}
      </CardContent>
    </Card>
  </div>
</div>
