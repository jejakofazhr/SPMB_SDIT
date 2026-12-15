<script lang="ts">
  import { pendingForm } from '#lib/actions/pending-form';
  import {
    AlertTriangle,
    ArrowLeft,
    CheckCircle2,
    ExternalLink,
    FileDown,
    FileText,
    LoaderCircle,
    RotateCcw,
    RotateCw,
    ZoomIn,
    ZoomOut
  } from '@lucide/svelte';
  import { EmptyState, StatusBadge } from '#lib/components/shared';
  import { Alert } from '#lib/components/ui/alert';
  import { Badge } from '#lib/components/ui/badge';
  import { Button } from '#lib/components/ui/button';
  import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card';
  import { Input } from '#lib/components/ui/input';
  import { Label } from '#lib/components/ui/label';
  import { Textarea } from '#lib/components/ui/textarea';
  import { CORRECTION_FIELDS, SELECTION_TRACK_META, SPMB_DOCUMENT_SPECS } from '#lib/schemas/spmb.schema';
  import type { RegistrationDocument } from '#lib/types/database.types';
  import { formatDateID, formatFileSize } from '#lib/utils/format';
  import type { ActionData, PageData } from './$types';

  interface Props {
    data: PageData;
    form: ActionData;
  }

  let { data, form }: Props = $props();

  const docLabelMap = Object.fromEntries(SPMB_DOCUMENT_SPECS.map((s) => [s.type, s.label]));

  let selectedDoc = $state<RegistrationDocument | null>(null);
  let signedPreviewUrl = $state<string | null>(null);
  let loadingPreview = $state(false);
  let previewError = $state<string | null>(null);
  let zoom = $state(100);
  let rotation = $state(0);

  let revisionTargetId = $state<string | null>(null);
  let revisionNoteInput = $state('');
  const round = $derived(data.correction?.round);
  const canReview = $derived(!data.readOnly && !round && data.registration.status !== 'draft');
  let selectedDocs = $state<Record<string, boolean>>({});
  let decisionStatus = $state<'verified' | 'accepted' | 'rejected'>('verified');
  let decisionNotes = $state('');

  const isSelectedPdf = $derived(selectedDoc?.mime_type === 'application/pdf');
  const reviewKey = $derived(`${data.registration.id}:${data.registration.updated_at}:${data.correction?.version}`);
  let previewRequest: AbortController | undefined;

  $effect.pre(() => {
    reviewKey;
    selectedDocs = {};
    revisionTargetId = null;
    revisionNoteInput = '';
    decisionStatus = 'verified';
    decisionNotes = '';
    clearPreview();
    return () => previewRequest?.abort();
  });

  $effect.pre(() => {
    const doc = selectedDoc;
    if (doc && !data.documents.some(d => d.id === doc.id && d.storage_path === doc.storage_path)) {
      clearPreview();
    }
  });

  function clearPreview() {
    previewRequest?.abort();
    selectedDoc = null;
    signedPreviewUrl = null;
    loadingPreview = false;
    previewError = null;
  }

  async function selectDocumentForPreview(doc: RegistrationDocument) {
    clearPreview();
    previewRequest = new AbortController();
    const { signal } = previewRequest;
    selectedDoc = doc;
    zoom = 100;
    rotation = 0;
    loadingPreview = true;

    try {
      const res = await fetch(`/api/storage/signed-url?path=${encodeURIComponent(doc.storage_path)}`, { signal });
      const payload = (await res.json()) as { signedUrl?: string; error?: string };
      if (signal.aborted) return;
      if (!res.ok || !payload.signedUrl) {
        previewError = payload.error ?? 'Gagal membuat tautan pratinjau sementara.';
        return;
      }
      signedPreviewUrl = payload.signedUrl;
    } catch {
      if (!signal.aborted) previewError = 'Gangguan jaringan saat memuat pratinjau dokumen.';
    } finally {
      if (!signal.aborted) loadingPreview = false;
    }
  }
</script>

<svelte:head>
  <title>Verifikasi {data.registration.registration_number} | Admin</title>
</svelte:head>

<div class="mx-auto max-w-7xl space-y-6">
  <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
    <div class="space-y-1">
      <a
        href={`/admin/spmb/pendaftar?year=${data.year.id}`}
        class="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
      >
        <ArrowLeft class="size-4" strokeWidth={1.75} aria-hidden="true" />
        Kembali ke Antrean Pendaftar
      </a>
      <div class="flex flex-wrap items-center gap-2.5">
        <h1 class="font-display text-2xl font-bold text-foreground">
          {data.registration.full_name}
        </h1>
        <StatusBadge status={data.registration.status} />
      </div>
      <p class="text-xs text-muted-foreground">
        {data.registration.registration_number} · {data.year.name} · {data.wave?.name ?? 'Gelombang'} · Jalur {SELECTION_TRACK_META[data.registration.track].label}
        {#if data.applicantEmail}
          · {data.applicantEmail}
        {/if}
      </p>
    </div>

    {#if data.registration.status !== 'draft'}
      <Button
        href={`/api/spmb/proof/${data.registration.id}`}
        target="_blank"
        rel="noreferrer"
        variant="outline"
        size="sm"
      >
        <FileDown class="size-4" strokeWidth={1.75} aria-hidden="true" />
        Kartu Bukti PDF
      </Button>
    {/if}
  </div>

  {#if data.readOnly}
    <Alert variant="warning" title="Arsip hanya baca">Tahun ajaran ini sudah tidak aktif.</Alert>
  {/if}
  {#if form?.success}
    <Alert variant="success" title="Keputusan tersimpan">{form.success}</Alert>
  {/if}
  {#if form?.error}
    <Alert variant="destructive" title="Gagal memproses">{form.error}</Alert>
  {/if}

  <div class="grid items-start gap-6 xl:grid-cols-[1.05fr_1fr]">
    <div class="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Biodata, Orang Tua & Asal Sekolah</CardTitle>
        </CardHeader>
        <CardContent>
          <dl class="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt class="text-xs text-muted-foreground">NIK / NISN</dt>
              <dd class="font-medium tabular-nums">
                {data.registration.nik || '-'} / {data.registration.nisn || '-'}
              </dd>
            </div>
            <div>
              <dt class="text-xs text-muted-foreground">Tempat, Tanggal Lahir</dt>
              <dd class="font-medium">
                {data.registration.birth_place || '-'},
                {data.registration.birth_date ? formatDateID(data.registration.birth_date) : '-'}
              </dd>
            </div>
            <div>
              <dt class="text-xs text-muted-foreground">Jenis Kelamin / Agama</dt>
              <dd class="font-medium">
                {data.registration.gender === 'L'
                  ? 'Laki-laki'
                  : data.registration.gender === 'P'
                    ? 'Perempuan'
                    : '-'}
                · {data.registration.religion || '-'}
              </dd>
            </div>
            <div>
              <dt class="text-xs text-muted-foreground">Asal Sekolah</dt>
              <dd class="font-medium">{data.registration.previous_school || '-'}</dd>
            </div>
            <div class="sm:col-span-2">
              <dt class="text-xs text-muted-foreground">Alamat Domisili</dt>
              <dd class="font-medium">{data.registration.address || '-'}</dd>
            </div>
            <div>
              <dt class="text-xs text-muted-foreground">Ayah & WhatsApp</dt>
              <dd class="font-medium tabular-nums">
                {data.parentData.father.name || '-'} ({data.parentData.father.phone || '-'})
              </dd>
            </div>
            <div>
              <dt class="text-xs text-muted-foreground">Ibu & WhatsApp</dt>
              <dd class="font-medium tabular-nums">
                {data.parentData.mother.name || '-'} ({data.parentData.mother.phone || '-'})
              </dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Verifikasi Per Berkas ({data.documents.length})</CardTitle>
          <CardDescription>
            Klik berkas untuk membuka pratinjau beresolusi penuh di panel kanan, lalu tetapkan Valid atau Minta Revisi.
          </CardDescription>
        </CardHeader>
        <CardContent class="space-y-3">
          {#if data.documents.length > 0}
            {#each data.documents as doc}
              {@const isSelected = selectedDoc?.id === doc.id}
              <div
                class={`rounded-xl border p-4 transition-colors ${
                  isSelected
                    ? 'border-primary bg-secondary/40'
                    : doc.status === 'revision_needed'
                      ? 'border-amber-300 bg-amber-50/60'
                      : 'border-border bg-card'
                }`}
              >
                <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <button
                    type="button"
                    onclick={() => selectDocumentForPreview(doc)}
                    class="flex min-w-0 flex-1 items-start gap-3 text-left"
                  >
                    <div class="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                      <FileText class="size-5" strokeWidth={1.75} aria-hidden="true" />
                    </div>
                    <div class="min-w-0">
                      <div class="flex flex-wrap items-center gap-2">
                        <span class="font-display text-sm font-bold text-foreground">
                          {docLabelMap[doc.doc_type] ?? doc.doc_type}
                        </span>
                        <StatusBadge status={doc.status} showDot={false} />
                      </div>
                      <p class="truncate text-xs text-muted-foreground tabular-nums">
                        {doc.file_name} · {formatFileSize(doc.file_size)}
                      </p>
                      {#if doc.revision_note}
                        <p class="mt-1 text-xs font-medium text-amber-900">
                          Catatan: {doc.revision_note}
                        </p>
                      {/if}
                    </div>
                  </button>

                  {#if canReview}
                  <div class="flex shrink-0 flex-wrap items-center gap-1.5">
                    <form method="POST" action="?/reviewDocument" use:pendingForm>
                      <input type="hidden" name="document_id" value={doc.id} />
                      <input type="hidden" name="updated_at" value={doc.updated_at} />
                      <input type="hidden" name="status" value="verified" />
                      <input type="hidden" name="revision_note" value="" />
                      <Button type="submit" pendingLabel="Menyimpan…" variant="secondary" size="sm">
                        <CheckCircle2 class="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                        Valid
                      </Button>
                    </form>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onclick={() => {
                        revisionTargetId = revisionTargetId === doc.id ? null : doc.id;
                        revisionNoteInput = doc.revision_note ?? '';
                      }}
                    >
                      <AlertTriangle class="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                      Revisi
                    </Button>
                  </div>
                  {/if}
                </div>

                {#if canReview && revisionTargetId === doc.id}
                  <form
                    method="POST"
                    action="?/reviewDocument"
                    use:pendingForm={() => {
                      return async ({ result, update }) => {
                        await update();
                        if (result.type === 'success') revisionTargetId = null;
                      };
                    }}
                    class="mt-3 flex flex-col gap-2 border-t border-border pt-3 sm:flex-row"
                  >
                    <input type="hidden" name="document_id" value={doc.id} />
                    <input type="hidden" name="updated_at" value={doc.updated_at} />
                    <input type="hidden" name="status" value="revision_needed" />
                    <label for={`rev-${doc.id}`} class="sr-only">Catatan revisi berkas</label>
                    <Input
                      id={`rev-${doc.id}`}
                      name="revision_note"
                      bind:value={revisionNoteInput}
                      placeholder="Contoh: Foto KK buram, mohon unggah ulang yang lebih jelas..."
                      required
                    />
                    <Button type="submit" pendingLabel="Menyimpan…" variant="cta" size="sm" class="shrink-0">
                      Simpan Revisi
                    </Button>
                  </form>
                {/if}
              </div>
            {/each}
          {:else}
            <EmptyState variant="empty" title="Belum ada berkas diunggah oleh pendaftar" />
          {/if}
        </CardContent>
      </Card>

      {#if data.correction && ['pending_verification', 'revision_needed'].includes(data.registration.status)}
        <Card>
          <CardHeader>
            <CardTitle>{round ? 'Menunggu koreksi orang tua' : 'Minta Koreksi'}</CardTitle>
            <CardDescription>
              {round ? 'Pemeriksaan dan keputusan dikunci sampai orang tua mengirim ulang atau panitia membatalkan permintaan.'
                : 'Pilih minimal satu kolom atau berkas. Berkas bertanda revisi wajib disertakan. Jika keliru, perbaiki hasil pemeriksaan di atas.'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {#key data.registration.id + ':' + data.correction.version}
              <form method="POST" action="?/correction" use:pendingForm class="space-y-4 text-sm">
                <input type="hidden" name="version" value={data.correction.version} />
                <input type="hidden" name="action" value={round ? 'cancel' : 'open'} />
                {#if round}
                  <p class="whitespace-pre-wrap break-words">{round.note}</p>
                  <ul class="list-disc pl-5">
                    {#each round.fields as key}<li>{CORRECTION_FIELDS[key]}</li>{/each}
                    {#each Object.entries(round.documents) as [key, reason]}
                      <li>{docLabelMap[key] ?? key} · {reason}</li>
                    {/each}
                  </ul>
                  <label class="block">Alasan pembatalan
                    <Textarea name="reason" required minlength={3} maxlength={600} />
                  </label>
                  <label class="flex items-start gap-2">
                    <input type="checkbox" required name="confirmed" />
                    Saya memahami bahwa usulan dan unggahan yang belum dikirim akan dibuang.
                  </label>
                  <Button type="submit" pendingLabel="Menyimpan…" variant="destructive">Batalkan Koreksi</Button>
                {:else}
                  {#if data.registration.status === 'revision_needed'}
                    <Alert variant="warning" title="Permintaan lama">Konfirmasi daftar dan catatan agar orang tua dapat mengedit.</Alert>
                  {/if}
                  <fieldset class="grid gap-2 sm:grid-cols-2">
                    <legend class="mb-2 font-bold">Biodata siswa, keluarga dan sekolah</legend>
                    {#each Object.entries(CORRECTION_FIELDS) as [key,label]}
                      <label class="flex items-center gap-2"><input type="checkbox" name="field" value={key} />{label}</label>
                    {/each}
                  </fieldset>
                  <fieldset class="space-y-2">
                    <legend class="font-bold">Berkas pengganti</legend>
                    {#each data.documents as doc (doc.id)}
                      {@const marked = doc.status === 'revision_needed'}
                      {@const label = docLabelMap[doc.doc_type] ?? doc.doc_type}
                      <div class="space-y-2 rounded-lg border p-3">
                        <label class="flex items-center gap-2">
                          {#if marked}
                            <input type="hidden" name="document" value={doc.doc_type} />
                            <input type="checkbox" checked disabled /> {label} (wajib)
                          {:else}
                            <input type="checkbox" name="document" value={doc.doc_type} bind:checked={selectedDocs[doc.id]} /> {label}
                          {/if}
                        </label>
                        {#if marked || selectedDocs[doc.id]}
                          <Input name={'reason:' + doc.doc_type} aria-label={'Alasan untuk ' + label}
                            placeholder="Alasan penggantian" required minlength={3} maxlength={400} value={doc.revision_note ?? ''} />
                        {/if}
                      </div>
                    {/each}
                  </fieldset>
                  <label class="block">Catatan untuk orang tua
                    <Textarea name="note" required minlength={3} maxlength={600}
                      value={data.registration.status === 'revision_needed' ? data.registration.verification_notes ?? '' : ''} />
                  </label>
                  <Button type="submit" pendingLabel="Menyimpan…" variant="cta">Kirim Permintaan Koreksi</Button>
                {/if}
              </form>
            {/key}
          </CardContent>
        </Card>
      {/if}

      {#if canReview && data.registration.status !== 'revision_needed'}
      <Card>
        <CardHeader>
          <CardTitle>Keputusan Status Pendaftaran</CardTitle>
          <CardDescription>
            Perubahan status otomatis dicatat pada Audit Trail dan mengirimkan email notifikasi Resend ke pendaftar.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form method="POST" action="?/decideRegistration" use:pendingForm class="space-y-4">
            <input type="hidden" name="updated_at" value={data.registration.updated_at} />
            <div class="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {#each [
                { value: 'verified', label: 'Terverifikasi' },
                { value: 'accepted', label: 'Diterima' },
                { value: 'rejected', label: 'Ditolak' }
              ] as opt}
                <label
                  class={`flex min-h-11 items-center justify-center rounded-lg border px-3 text-xs font-semibold transition-colors ${
                    decisionStatus === opt.value
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-card text-foreground hover:bg-muted'
                  }`}
                >
                  <input
                    type="radio"
                    name="status"
                    value={opt.value}
                    bind:group={decisionStatus}
                    class="sr-only"
                  />
                  {opt.label}
                </label>
              {/each}
            </div>

            <div class="space-y-1.5">
              <Label for="verif-notes">
                Catatan Verifikator {decisionStatus === 'rejected' ? '(Wajib)' : '(Opsional)'}
              </Label>
              <Textarea
                id="verif-notes"
                name="verification_notes"
                bind:value={decisionNotes}
                rows={3}
                placeholder="Tuliskan catatan untuk pendaftar dan riwayat audit panitia..."
              />
            </div>

            <Button type="submit" pendingLabel="Menyimpan…" variant="default">Simpan Keputusan & Kirim Notifikasi</Button>
          </form>
        </CardContent>
      </Card>
      {/if}

      <Card>
        <CardHeader>
          <CardTitle>Riwayat Perubahan (Audit Trail)</CardTitle>
        </CardHeader>
        <CardContent>
          {#if data.logs.length > 0}
            <ol class="space-y-2.5">
              {#each data.logs as log}
                <li class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/40 px-4 py-2.5 text-xs">
                  <div class="flex flex-wrap items-center gap-2">
                    <StatusBadge status={log.to_status} showDot={false} />
                    <span class="text-foreground">{log.note || 'Pembaruan status'}</span>
                  </div>
                  <Badge variant="outline" class="tabular-nums">{formatDateID(log.created_at)}</Badge>
                </li>
              {/each}
            </ol>
          {:else}
            <EmptyState variant="empty" title="Belum ada riwayat perubahan status" />
          {/if}
        </CardContent>
      </Card>
    </div>

    <div class="xl:sticky xl:top-20">
      <Card class="overflow-hidden">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/60 px-4 py-3">
          <div class="min-w-0">
            <p class="truncate font-display text-sm font-bold text-foreground">
              {selectedDoc ? docLabelMap[selectedDoc.doc_type] ?? selectedDoc.doc_type : 'Pratinjau Dokumen'}
            </p>
            <p class="truncate text-[11px] text-muted-foreground">
              {selectedDoc ? selectedDoc.file_name : 'Pilih berkas di panel kiri'}
            </p>
          </div>

          {#if signedPreviewUrl}
            <div class="flex flex-wrap items-center gap-1">
              {#if !isSelectedPdf}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-label="Perkecil gambar"
                  onclick={() => {
                    zoom = Math.max(50, zoom - 25);
                  }}
                >
                  <ZoomOut class="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                </Button>
                <span class="px-1.5 text-xs font-semibold tabular-nums text-muted-foreground">
                  {zoom}%
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-label="Perbesar gambar"
                  onclick={() => {
                    zoom = Math.min(250, zoom + 25);
                  }}
                >
                  <ZoomIn class="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-label="Putar gambar 90 derajat"
                  onclick={() => {
                    rotation = (rotation + 90) % 360;
                  }}
                >
                  <RotateCw class="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label="Reset tampilan"
                  onclick={() => {
                    zoom = 100;
                    rotation = 0;
                  }}
                >
                  <RotateCcw class="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                </Button>
              {/if}

              <Button
                href={signedPreviewUrl}
                target="_blank"
                rel="noreferrer"
                variant="secondary"
                size="sm"
                aria-label="Buka berkas di tab baru"
              >
                <ExternalLink class="size-3.5" strokeWidth={1.75} aria-hidden="true" />
              </Button>
            </div>
          {/if}
        </div>

        <div class="flex h-[540px] items-center justify-center overflow-auto bg-[#0f1d17]/5 p-4">
          {#if loadingPreview}
            <div class="flex flex-col items-center gap-2 text-xs text-muted-foreground">
              <LoaderCircle class="size-6 animate-spin text-primary" strokeWidth={1.75} aria-hidden="true" />
              <span>Memuat tautan dokumen aman...</span>
            </div>
          {:else if previewError}
            <Alert variant="destructive" title="Pratinjau gagal">{previewError}</Alert>
          {:else if signedPreviewUrl && selectedDoc}
            {#if isSelectedPdf}
              <iframe
                src={signedPreviewUrl}
                title={`Pratinjau PDF ${selectedDoc.file_name}`}
                width="640"
                height="500"
                class="h-full w-full rounded-lg border border-border bg-white"
              ></iframe>
            {:else}
              <img
                src={signedPreviewUrl}
                alt={selectedDoc.file_name}
                width="800"
                height="600"
                style={`transform: scale(${zoom / 100}) rotate(${rotation}deg); transform-origin: center center;`}
                class="max-h-full max-w-full rounded-lg object-contain transition-transform duration-150"
              />
            {/if}
          {:else}
            <EmptyState
              variant="empty"
              title="Belum ada berkas dipilih"
              description="Klik salah satu berkas pada daftar di sisi kiri untuk meninjaunya langsung di layar belah ini."
            />
          {/if}
        </div>
      </Card>
    </div>
  </div>
</div>
