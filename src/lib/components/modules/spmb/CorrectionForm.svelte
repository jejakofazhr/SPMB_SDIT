<script lang="ts">
  import { enhance } from '$app/forms';
  import { untrack } from 'svelte';
  import { Alert } from '#lib/components/ui/alert';
  import { Button } from '#lib/components/ui/button';
  import { Input } from '#lib/components/ui/input';
  import {
    CORRECTION_FIELDS, SPMB_DOCUMENT_SPECS, correctionProgress, correctionValues
  } from '#lib/schemas/spmb.schema';
  import type { Registration, RegistrationDocument, SpmbCorrection } from '#lib/types/database.types';
  import PrivateDocUploader from './PrivateDocUploader.svelte';

  let { registration, round, documents }: {
    registration: Registration;
    round: SpmbCorrection;
    documents: RegistrationDocument[];
  } = $props();

  // The parent keys this form by the loaded round and version. Keep unsaved edits across uploads.
  const original = $derived(correctionValues(registration));
  let values = $state(untrack(() => ({ ...original, ...round.changes })));
  let uploads = $state(untrack(() => ({ ...round.uploads })));
  let version = $state(untrack(() => round.version));
  let busy = $state(false);
  let error = $state('');
  let saved = $state(false);
  const progress = $derived(correctionProgress(registration, round, values, uploads));

  function label(key: string) {
    return CORRECTION_FIELDS[key] ?? SPMB_DOCUMENT_SPECS.find(s => s.type === key)?.label ?? key;
  }
</script>

<section id="koreksi" class="scroll-mt-24 space-y-4 text-sm">
  <Alert variant="warning" title="Koreksi dari panitia">
    <p class="whitespace-pre-wrap break-words">{round.note}</p>
    <p class="mt-2">Hubungi panitia jika permintaan keliru atau data yang perlu diubah terkunci.</p>
    <a class="mt-3 inline-block font-semibold underline" href={'#edit-' + (progress.missing[0] ?? progress.editableKeys[0])}>
      {progress.editableKeys.length - progress.missing.length} dari {progress.editableKeys.length} lengkap ·
      {progress.missing.length ? 'Lanjutkan koreksi' : 'Periksa koreksi'}
    </a>
  </Alert>

  <form method="POST" action="?/correction" class="space-y-4"
    use:enhance={({ cancel, formData }) => {
      if (busy) return cancel();
      saved = false;
      error = '';
      if (formData.get('action') === 'submit' && progress.missing.length) {
        error = 'Lengkapi koreksi berikut — ' + progress.missing.map(label).join(', ') + '.';
        return cancel();
      }
      busy = true;
      return async ({ result, update }) => {
        try {
          if (result.type === 'success' && result.data?.version) {
            version = Number(result.data.version);
            if (result.data.submitted) await update();
            else saved = true;
          } else if (result.type === 'failure') {
            error = String(result.data?.error ?? 'Periksa isian dan coba lagi.');
          } else {
            error = 'Koneksi terputus atau sesi berakhir. Coba lagi atau muat ulang portal.';
          }
        } finally {
          busy = false;
        }
      };
    }}>
    <input type="hidden" name="registration_id" value={registration.id} />
    <input type="hidden" name="version" value={version} />

    {#each round.fields as key}
      <div class="scroll-mt-24 space-y-1" id={'edit-' + key}>
        <label class="font-bold" for={'value-' + key}>{label(key)}</label>
        <p class="break-words text-xs text-muted-foreground">Data awal · {original[key] || 'Kosong'}</p>
        {#if key === 'gender'}
          <select id={'value-' + key} name={'change:' + key} bind:value={values[key]}
            disabled={busy} onchange={() => saved = false} class="w-full rounded-lg border p-2">
            <option value="L">Laki-laki</option>
            <option value="P">Perempuan</option>
          </select>
        {:else}
          <Input id={'value-' + key} name={'change:' + key} type={key === 'birth_date' ? 'date' : 'text'}
            bind:value={values[key]} disabled={busy} oninput={() => saved = false} />
        {/if}
        <p class="text-xs text-muted-foreground">
          {progress.missing.includes(key) ? 'Masukkan nilai berbeda yang valid.' : 'Lengkap'}
        </p>
      </div>
    {/each}

    {#each Object.entries(round.documents) as [key, reason]}
      {@const doc = documents.find(d => d.doc_type === key)}
      {@const upload = uploads[key]}
      {#if doc}
        {@const spec = SPMB_DOCUMENT_SPECS.find(s => s.type === key)}
        <div class="scroll-mt-24 space-y-2" id={'edit-' + key}>
          <p class="break-words"><strong>{label(key)} · {upload ? 'Pengganti tersimpan' : 'Wajib diganti'}</strong> — {reason}</p>
          <PrivateDocUploader
            spec={{ type: doc.doc_type, label: label(key), required: true,
              description: 'Berkas pengganti langsung disimpan sebagai usulan. Maksimal 5 MB.',
              accept: spec?.accept ?? 'image/jpeg,image/png,image/webp,application/pdf' }}
            registrationId={registration.id}
            document={upload ? { ...doc, ...upload, status: 'pending_verification', revision_note: null } : doc}
            editable={!busy}
            correctionVersion={version}
            onUploading={(active) => { busy = active; if (active) error = ''; }}
            onUploaded={(file, next) => { uploads[key] = file; version = next; }}
          />
        </div>
      {:else}
        <p role="alert">{label(key)} tidak ditemukan. Hubungi panitia.</p>
      {/if}
    {/each}

    <p class="text-xs text-muted-foreground">Data resmi tetap sama sampai Anda memilih Kirim Ulang.</p>
    {#if error}<p role="alert" class="text-destructive">{error}</p>{/if}
    {#if saved}<p role="status" class="text-primary">Koreksi tersimpan. Anda dapat melanjutkan nanti.</p>{/if}
    <div class="flex flex-wrap gap-2">
      <Button type="submit" name="action" value="save" variant="outline" disabled={busy}>Simpan Koreksi</Button>
      <Button type="submit" name="action" value="submit" variant="cta" disabled={busy}>Kirim Ulang</Button>
    </div>
  </form>

  <details class="rounded-xl border p-4">
    <summary class="cursor-pointer font-bold">Biodata terkunci</summary>
    <dl class="mt-3 grid gap-3 sm:grid-cols-2">
      {#each Object.entries(CORRECTION_FIELDS) as [key, title]}
        {#if !round.fields.includes(key)}
          <div><dt class="text-xs text-muted-foreground">{title}</dt><dd class="break-words">{original[key] || '—'}</dd></div>
        {/if}
      {/each}
    </dl>
  </details>
</section>
