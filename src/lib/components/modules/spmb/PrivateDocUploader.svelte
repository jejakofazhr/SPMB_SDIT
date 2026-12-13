<script lang="ts">
  import {
    AlertTriangle,
    ExternalLink,
    FileText,
    LoaderCircle,
    Trash2,
    Upload
  } from '@lucide/svelte';
  import { StatusBadge } from '#lib/components/shared';
  import { Badge } from '#lib/components/ui/badge';
  import { Button } from '#lib/components/ui/button';
  import type { SpmbDocumentSpec } from '#lib/schemas/spmb.schema';
  import type { CorrectionUpload, RegistrationDocument } from '#lib/types/database.types';
  import { formatFileSize } from '#lib/utils/format';
  import { compressImageFile } from '#lib/utils/image-compress';

  interface Props {
    spec: SpmbDocumentSpec;
    registrationId: string;
    document?: RegistrationDocument | null;
    editable?: boolean;
    canDeleteDraft?: boolean;
    correctionVersion?: number;
    onUploading?: (active: boolean) => void;
    onUploaded?: (upload: CorrectionUpload, version: number) => void;
    onChanged?: (doc: RegistrationDocument | null) => void;
  }

  let {
    spec,
    registrationId,
    document = null,
    editable = true,
    canDeleteDraft = false,
    correctionVersion,
    onUploading,
    onUploaded,
    onChanged = undefined
  }: Props = $props();

  let inputEl = $state<HTMLInputElement | null>(null);
  let dragging = $state(false);
  let uploadPhase = $state<'idle' | 'compressing' | 'uploading'>('idle');
  let opening = $state(false);
  let deleting = $state(false);
  let errorMessage = $state<string | null>(null);
  let compressionSummary = $state<string | null>(null);

  const busy = $derived(uploadPhase !== 'idle');
  const needsRevision = $derived(document?.status === 'revision_needed');
  const isLockedVerified = $derived(document?.status === 'verified');
  const allowUpload = $derived(editable && !isLockedVerified);

  async function processFile(rawFile: File | undefined) {
    if (!rawFile || busy || !allowUpload) return;
    errorMessage = null;
    compressionSummary = null;

    if (rawFile.size > 20 * 1024 * 1024) {
      errorMessage = 'Ukuran berkas mentah terlalu besar (maksimal 20 MB sebelum kompresi).';
      return;
    }

    onUploading?.(true);
    let fileToUpload = rawFile;
    try {
      if (rawFile.type.startsWith('image/')) {
        uploadPhase = 'compressing';
        // Keep pas_foto and scan uploads as JPEG so pdf-lib and browser previews stay universally compatible.
        const maxDimension = spec.type === 'pas_foto' ? 900 : 1800;
        const quality = spec.type === 'pas_foto' ? 0.85 : 0.82;
        const compressed = await compressImageFile(rawFile, {
          maxDimension,
          quality,
          outputMime: 'image/jpeg'
        });
        fileToUpload = compressed.file;
        if (compressed.compressed && compressed.finalSize < compressed.originalSize) {
          compressionSummary = `Foto dikompresi: ${formatFileSize(compressed.originalSize)} -> ${formatFileSize(compressed.finalSize)}`;
        }
      }

      if (fileToUpload.size > 5 * 1024 * 1024) {
        errorMessage = 'Ukuran berkas melebihi batas maksimal 5 MB.';
        compressionSummary = null;
        return;
      }

      uploadPhase = 'uploading';
      const fd = new FormData();
      fd.set('registration_id', registrationId);
      fd.set('doc_type', spec.type);
      fd.set('file', fileToUpload);
      if (correctionVersion !== undefined) fd.set('correction_version', String(correctionVersion));

      const res = await fetch('/api/spmb/documents', { method: 'POST', body: fd });
      const payload = (await res.json()) as { data?: RegistrationDocument | CorrectionUpload; version?: number; error?: string };

      if (!res.ok || !payload.data) {
        errorMessage = payload.error ?? 'Unggah berkas gagal.';
        compressionSummary = null;
        return;
      }

      if (correctionVersion !== undefined && payload.version) {
        onUploaded?.(payload.data, payload.version);
      } else if (correctionVersion === undefined && 'id' in payload.data) {
        onChanged?.(payload.data);
      } else {
        errorMessage = 'Respons unggahan tidak lengkap. Muat ulang halaman.';
      }
    } catch {
      errorMessage = 'Gangguan jaringan saat mengunggah berkas privat.';
      compressionSummary = null;
    } finally {
      uploadPhase = 'idle';
      onUploading?.(false);
      if (inputEl) inputEl.value = '';
    }
  }

  function handleFileChange(event: Event) {
    const target = event.currentTarget as HTMLInputElement;
    void processFile(target.files?.[0]);
  }

  function handleDrop(event: DragEvent) {
    event.preventDefault();
    dragging = false;
    if (!allowUpload) return;
    void processFile(event.dataTransfer?.files?.[0]);
  }

  async function openPreview() {
    if (!document) return;
    opening = true;
    errorMessage = null;
    try {
      const res = await fetch(
        `/api/storage/signed-url?path=${encodeURIComponent(document.storage_path)}`
      );
      const payload = (await res.json()) as { signedUrl?: string; error?: string };
      if (!res.ok || !payload.signedUrl) {
        errorMessage = payload.error ?? 'Gagal membuat tautan pratinjau.';
        return;
      }
      window.open(payload.signedUrl, '_blank', 'noopener,noreferrer');
    } catch {
      errorMessage = 'Gangguan jaringan saat memuat pratinjau dokumen.';
    } finally {
      opening = false;
    }
  }

  async function handleDelete() {
    if (!document || !canDeleteDraft) return;
    deleting = true;
    errorMessage = null;
    try {
      const res = await fetch('/api/spmb/documents', {
        method: 'DELETE',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ documentId: document.id })
      });
      const payload = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !payload.ok) {
        errorMessage = payload.error ?? 'Gagal menghapus berkas.';
        return;
      }
      onChanged?.(null);
    } catch {
      errorMessage = 'Gangguan jaringan saat menghapus berkas.';
    } finally {
      deleting = false;
    }
  }
</script>

<div
  role="region"
  aria-label={spec.label}
  ondragover={(e) => {
    if (!allowUpload) return;
    e.preventDefault();
    dragging = true;
  }}
  ondragleave={() => {
    dragging = false;
  }}
  ondrop={handleDrop}
  class={`rounded-xl border p-4 transition-colors ${
    needsRevision
      ? 'border-amber-300 bg-amber-50/70'
      : dragging
        ? 'border-primary bg-secondary/70'
        : 'border-border bg-card'
  }`}
>
  <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
    <div class="min-w-0 space-y-1">
      <div class="flex flex-wrap items-center gap-2">
        <p class="font-display text-sm font-bold text-foreground">{spec.label}</p>
        <Badge variant={spec.required ? 'secondary' : 'outline'}>
          {spec.required ? 'Wajib' : 'Opsional'}
        </Badge>
        {#if document}
          <StatusBadge status={document.status} showDot={false} />
        {/if}
      </div>
      <p class="text-xs leading-relaxed text-muted-foreground">{spec.description}</p>
    </div>

    {#if allowUpload || busy}
      <div class="shrink-0">
        <input
          bind:this={inputEl}
          type="file"
          accept={spec.accept}
          onchange={handleFileChange}
          disabled={busy}
          class="sr-only"
        />
        <Button
          type="button"
          variant={needsRevision ? 'cta' : document ? 'outline' : 'default'}
          size="sm"
          disabled={busy}
          onclick={() => inputEl?.click()}
        >
          {#if uploadPhase === 'compressing'}
            <LoaderCircle class="size-4 animate-spin" strokeWidth={1.75} aria-hidden="true" />
            Mengompresi...
          {:else if uploadPhase === 'uploading'}
            <LoaderCircle class="size-4 animate-spin" strokeWidth={1.75} aria-hidden="true" />
            Mengunggah...
          {:else}
            <Upload class="size-4" strokeWidth={1.75} aria-hidden="true" />
            {needsRevision ? 'Unggah Ulang' : document ? 'Ganti Berkas' : 'Unggah Berkas'}
          {/if}
        </Button>
      </div>
    {/if}
  </div>

  {#if needsRevision && document?.revision_note}
    <div class="mt-3 flex items-start gap-2 rounded-lg border border-amber-300 bg-white px-3 py-2.5 text-xs text-amber-950">
      <AlertTriangle class="mt-0.5 size-4 shrink-0 text-amber-600" strokeWidth={1.75} aria-hidden="true" />
      <span><strong>Catatan Verifikator:</strong> {document.revision_note}</span>
    </div>
  {/if}

  {#if document}
    <div class="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/50 px-3 py-2.5">
      <div class="flex min-w-0 items-center gap-2.5">
        <FileText class="size-4 shrink-0 text-primary" strokeWidth={1.75} aria-hidden="true" />
        <div class="min-w-0">
          <p class="truncate text-xs font-semibold text-foreground">{document.file_name}</p>
          <p class="text-[11px] text-muted-foreground tabular-nums">
            {formatFileSize(document.file_size)} · Brankas Privat
          </p>
        </div>
      </div>

      <div class="flex items-center gap-1.5">
        <Button type="button" variant="outline" size="sm" disabled={opening} onclick={openPreview}>
          {#if opening}
            <LoaderCircle class="size-3.5 animate-spin" strokeWidth={1.75} aria-hidden="true" />
          {:else}
            <ExternalLink class="size-3.5" strokeWidth={1.75} aria-hidden="true" />
          {/if}
          Pratinjau
        </Button>
        {#if canDeleteDraft && !isLockedVerified}
          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={deleting}
            onclick={handleDelete}
            aria-label={`Hapus berkas ${spec.label}`}
          >
            <Trash2 class="size-3.5" strokeWidth={1.75} aria-hidden="true" />
          </Button>
        {/if}
      </div>
    </div>
  {/if}

  {#if compressionSummary}
    <p class="mt-2 text-[11px] font-medium text-primary tabular-nums">{compressionSummary}</p>
  {/if}

  {#if errorMessage}
    <p role="alert" class="mt-2 text-xs font-medium text-destructive">{errorMessage}</p>
  {/if}
</div>
