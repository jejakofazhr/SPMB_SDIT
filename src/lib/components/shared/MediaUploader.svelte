<script lang="ts">
  import { FileText, LoaderCircle, Upload } from '@lucide/svelte';
  import { Button } from '#lib/components/ui/button';
  import { cn } from '#lib/utils/cn';
  import { formatFileSize } from '#lib/utils/format';
  import { compressImageFile } from '#lib/utils/image-compress';

  export interface UploadedMediaInfo {
    publicUrl: string;
    storagePath: string;
    fileName: string;
    fileSize: number;
    mimeType: string;
  }

  interface Props {
    folder?: string;
    accept?: string;
    label?: string;
    helperText?: string;
    currentUrl?: string | null;
    currentFileName?: string | null;
    onUploaded?: (info: UploadedMediaInfo) => void;
    class?: string;
  }

  let {
    folder = 'cms',
    accept = 'image/jpeg,image/png,image/webp,image/svg+xml',
    label = 'Unggah Berkas ke Media Publik',
    helperText = 'Format JPG, PNG, WebP (otomatis dikompresi ke WebP), atau PDF maks 5 MB.',
    currentUrl = null,
    currentFileName = null,
    onUploaded = undefined,
    class: className = ''
  }: Props = $props();

  let inputEl = $state<HTMLInputElement | null>(null);
  let phase = $state<'idle' | 'compressing' | 'uploading'>('idle');
  let errorMessage = $state<string | null>(null);
  let compressionSummary = $state<string | null>(null);
  let lastUploaded = $state<UploadedMediaInfo | null>(null);

  const busy = $derived(phase !== 'idle');
  const isPdfOnly = $derived(accept === 'application/pdf');
  const previewUrl = $derived(lastUploaded?.publicUrl || currentUrl || null);

  function getPresetForFolder(targetFolder: string): { maxDimension: number; quality: number } {
    if (targetFolder.includes('hero') || targetFolder.includes('banner')) {
      return { maxDimension: 1600, quality: 0.84 };
    }
    if (targetFolder.includes('staff') || targetFolder.includes('logo')) {
      return { maxDimension: 1000, quality: 0.82 };
    }
    return { maxDimension: 1280, quality: 0.82 };
  }

  async function handleFileChange(event: Event) {
    const target = event.currentTarget as HTMLInputElement;
    const rawFile = target.files?.[0];
    if (!rawFile) return;

    errorMessage = null;
    compressionSummary = null;

    if (rawFile.size > 20 * 1024 * 1024) {
      errorMessage = 'Ukuran berkas mentah terlalu besar (maksimal 20 MB sebelum kompresi).';
      target.value = '';
      return;
    }

    let fileToUpload = rawFile;
    try {
      if (rawFile.type.startsWith('image/') && rawFile.type !== 'image/svg+xml') {
        phase = 'compressing';
        const preset = getPresetForFolder(folder);
        const compressed = await compressImageFile(rawFile, {
          maxDimension: preset.maxDimension,
          quality: preset.quality,
          outputMime: 'image/webp'
        });
        fileToUpload = compressed.file;
        if (compressed.compressed && compressed.finalSize < compressed.originalSize) {
          compressionSummary = `Dikompresi otomatis: ${formatFileSize(compressed.originalSize)} -> ${formatFileSize(compressed.finalSize)}`;
        }
      }

      if (fileToUpload.size > 5 * 1024 * 1024) {
        errorMessage = 'Ukuran berkas setelah kompresi masih melebihi batas maksimal 5 MB.';
        return;
      }

      phase = 'uploading';
      const formData = new FormData();
      formData.set('file', fileToUpload);
      formData.set('folder', folder);

      const response = await fetch('/api/cms/upload', {
        method: 'POST',
        body: formData
      });
      const payload = (await response.json()) as { data?: UploadedMediaInfo; error?: string };

      if (!response.ok || !payload.data) {
        errorMessage = payload.error || 'Gagal mengunggah berkas.';
        compressionSummary = null;
        return;
      }

      lastUploaded = payload.data;
      onUploaded?.(payload.data);
    } catch {
      errorMessage = 'Terjadi gangguan jaringan saat mengunggah berkas.';
      compressionSummary = null;
    } finally {
      phase = 'idle';
      target.value = '';
    }
  }
</script>

<div class={cn('space-y-2.5 rounded-xl border border-dashed border-input bg-muted/50 p-4', className)}>
  <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
    <div class="min-w-0 space-y-0.5">
      <p class="text-sm font-semibold text-foreground">{label}</p>
      <p class="text-xs text-muted-foreground">{helperText}</p>
    </div>

    <div class="shrink-0">
      <input
        bind:this={inputEl}
        type="file"
        {accept}
        class="sr-only"
        onchange={handleFileChange}
        disabled={busy}
      />
      <Button
        type="button"
        variant="secondary"
        size="sm"
        disabled={busy}
        onclick={() => inputEl?.click()}
      >
        {#if phase === 'compressing'}
          <LoaderCircle class="size-4 animate-spin" strokeWidth={1.75} aria-hidden="true" />
          Mengompresi...
        {:else if phase === 'uploading'}
          <LoaderCircle class="size-4 animate-spin" strokeWidth={1.75} aria-hidden="true" />
          Mengunggah...
        {:else}
          <Upload class="size-4" strokeWidth={1.75} aria-hidden="true" />
          {isPdfOnly ? 'Pilih PDF' : 'Pilih Berkas'}
        {/if}
      </Button>
    </div>
  </div>

  {#if errorMessage}
    <p role="alert" class="text-xs font-medium text-destructive">{errorMessage}</p>
  {/if}

  {#if compressionSummary}
    <p class="text-[11px] font-medium text-primary tabular-nums">{compressionSummary}</p>
  {/if}

  {#if previewUrl}
    <div class="flex items-center gap-3 rounded-lg border border-border bg-background p-2.5">
      {#if isPdfOnly || previewUrl.toLowerCase().endsWith('.pdf') || lastUploaded?.mimeType === 'application/pdf'}
        <div class="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
          <FileText class="size-5" strokeWidth={1.75} aria-hidden="true" />
        </div>
        <div class="min-w-0 flex-1">
          <p class="truncate text-xs font-semibold text-foreground">
            {lastUploaded?.fileName || currentFileName || 'Dokumen PDF terunggah'}
          </p>
          {#if lastUploaded}
            <p class="text-[11px] text-muted-foreground tabular-nums">
              {formatFileSize(lastUploaded.fileSize)}
            </p>
          {/if}
        </div>
      {:else}
        <img
          src={previewUrl}
          alt="Pratinjau media terunggah"
          width="56"
          height="42"
          class="h-10 w-14 shrink-0 rounded-md border border-border object-cover"
        />
        <p class="min-w-0 flex-1 truncate text-xs text-muted-foreground">
          {lastUploaded?.fileName || previewUrl}
        </p>
      {/if}
    </div>
  {/if}
</div>
