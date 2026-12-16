<script lang="ts">
  import { enhance } from '$app/forms';
  import {
    ArrowLeft,
    ArrowRight,
    Check,
    Lock,
    Save,
    Send
  } from '@lucide/svelte';
  import { PrivateDocUploader } from '#lib/components/modules/spmb';
  import { EmptyState, StatusBadge } from '#lib/components/shared';
  import { Alert } from '#lib/components/ui/alert';
  import { Button } from '#lib/components/ui/button';
  import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card';
  import { Input } from '#lib/components/ui/input';
  import { Label } from '#lib/components/ui/label';
  import { Textarea } from '#lib/components/ui/textarea';
  import { SCHOOL_IDENTITY } from '#lib/config/navigation';
  import { SELECTION_TRACK_META, SPMB_DOCUMENT_SPECS } from '#lib/schemas/spmb.schema';
  import type { RegistrationDocument, SelectionTrack } from '#lib/types/database.types';
  import type { ActionData, PageData } from './$types';

  interface Props {
    data: PageData;
    form: ActionData;
  }

  let { data, form }: Props = $props();

  const initialReg = $derived(data.bundle.registration);

  let step = $state(1);
  let registrationId = $state('');
  let registrationNumber = $state('');
  let documents = $state<RegistrationDocument[]>([]);

  let waveId = $state('');
  let track = $state<SelectionTrack>('reguler');
  let fullName = $state('');
  let nisn = $state('');
  let nik = $state('');
  let gender = $state('');
  let birthPlace = $state('');
  let birthDate = $state('');
  let religion = $state('Islam');
  let address = $state('');
  let village = $state('');
  let district = $state('');
  let city = $state('Banyumas');
  let province = $state('Jawa Tengah');
  let postalCode = $state('');
  let phone = $state('');

  let fatherName = $state('');
  let fatherNik = $state('');
  let fatherOccupation = $state('');
  let fatherPhone = $state('');
  let fatherIncome = $state('');

  let motherName = $state('');
  let motherNik = $state('');
  let motherOccupation = $state('');
  let motherPhone = $state('');
  let motherIncome = $state('');

  let guardianName = $state('');
  let guardianRelation = $state('');
  let guardianOccupation = $state('');
  let guardianPhone = $state('');

  let previousSchool = $state('');
  let previousSchoolNpsn = $state('');
  let graduationYear = $state('');
  let averageScore = $state('');

  let hydrated = false;
  $effect(() => {
    if (hydrated) return;
    hydrated = true;

    const reg = data.bundle.registration;
    step = data.initialStep;
    registrationId = reg?.id ?? '';
    registrationNumber = reg?.registration_number ?? '';
    documents = data.bundle.documents;

    waveId = reg ? (data.waveContext.waves.some(w => w.id === reg.wave_id) ? reg.wave_id : '')
      : data.waveContext.waves[0]?.id ?? '';
    track = reg?.track ?? 'reguler';
    fullName = reg?.full_name ?? data.profile?.full_name ?? '';
    nisn = reg?.nisn ?? '';
    nik = reg?.nik ?? '';
    gender = reg?.gender ?? '';
    birthPlace = reg?.birth_place ?? '';
    birthDate = reg?.birth_date ?? '';
    religion = reg?.religion ?? 'Islam';
    address = reg?.address ?? '';
    village = reg?.village ?? '';
    district = reg?.district ?? '';
    city = reg?.city ?? 'Banyumas';
    province = reg?.province ?? 'Jawa Tengah';
    postalCode = reg?.postal_code ?? '';
    phone = reg?.phone ?? data.profile?.phone ?? '';

    fatherName = data.parentData.father.name;
    fatherNik = data.parentData.father.nik;
    fatherOccupation = data.parentData.father.occupation;
    fatherPhone = data.parentData.father.phone || data.profile?.phone || '';
    fatherIncome = data.parentData.father.income;

    motherName = data.parentData.mother.name;
    motherNik = data.parentData.mother.nik;
    motherOccupation = data.parentData.mother.occupation;
    motherPhone = data.parentData.mother.phone;
    motherIncome = data.parentData.mother.income;

    guardianName = data.parentData.guardian.name;
    guardianRelation = data.parentData.guardian.relation;
    guardianOccupation = data.parentData.guardian.occupation;
    guardianPhone = data.parentData.guardian.phone;

    previousSchool = reg?.previous_school ?? '';
    previousSchoolNpsn = reg?.previous_school_npsn ?? '';
    graduationYear = reg?.graduation_year ? String(reg.graduation_year) : '';
    averageScore =
      reg?.average_score !== null && reg?.average_score !== undefined
        ? String(reg.average_score)
        : '';
  });

  let savingDraft = $state(false);
  let submittingFinal = $state(false);
  let savedTimestamp = $state<string | null>(null);
  let wizardFormEl = $state<HTMLFormElement | null>(null);
  let draftTriggerEl = $state<HTMLButtonElement | null>(null);
  let pendingStepAfterDraft = $state<number | null>(null);

  const isEditable = $derived(
    !initialReg || initialReg.status === 'draft'
  );
  const requiredUploadedCount = $derived(
    SPMB_DOCUMENT_SPECS.filter(
      (spec) => spec.required && documents.some((doc) => doc.doc_type === spec.type)
    ).length
  );
  const totalRequiredDocs = SPMB_DOCUMENT_SPECS.filter((s) => s.required).length;

  const stepList = [
    { num: 1, title: 'Biodata Siswa' },
    { num: 2, title: 'Orang Tua / Wali' },
    { num: 3, title: 'Asal Sekolah & Jalur' },
    { num: 4, title: 'Dokumen & Kirim' }
  ];

  function findDoc(docType: string): RegistrationDocument | null {
    return documents.find((d) => d.doc_type === docType) ?? null;
  }

  function handleDocChange(docType: string, updated: RegistrationDocument | null) {
    if (!updated) {
      documents = documents.filter((d) => d.doc_type !== docType);
      return;
    }
    const exists = documents.some((d) => d.doc_type === docType);
    documents = exists
      ? documents.map((d) => (d.doc_type === docType ? updated : d))
      : [...documents, updated];
  }

  function goToStep(targetStep: number) {
    if (targetStep === 4 && !registrationId && isEditable && draftTriggerEl) {
      pendingStepAfterDraft = 4;
      draftTriggerEl.click();
      return;
    }
    step = targetStep;
  }

  function formatSavedClock(iso: string): string {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  }
</script>

<svelte:head>
  <title>Formulir Pendaftaran SPMB | {SCHOOL_IDENTITY.name}</title>
</svelte:head>

<div class="min-h-screen bg-muted pb-16">
  <header class="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur-xs">
    <div class="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3.5">
      <a
        href="/portal"
        class="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-semibold text-foreground hover:bg-muted"
      >
        <ArrowLeft class="size-4" strokeWidth={1.75} aria-hidden="true" />
        Portal Status
      </a>

      <div class="min-w-0 text-right">
        <p class="truncate font-display text-sm font-bold text-foreground">
          Formulir SPMB {data.waveContext.activeYear?.name ?? ''}
        </p>
        <p class="truncate text-xs text-muted-foreground">
          {#if registrationNumber}
            {registrationNumber}
          {:else}
            Draf Pendaftaran Baru
          {/if}
          {#if savedTimestamp}
            · Tersimpan {formatSavedClock(savedTimestamp)}
          {/if}
        </p>
      </div>
    </div>
  </header>

  <main class="mx-auto max-w-4xl space-y-6 px-4 py-8">
    {#if data.waveContext.waves.length === 0 && (!initialReg || initialReg.status === 'draft')}
      <EmptyState
        variant="empty"
        title="Pendaftaran gelombang belum dibuka"
        description="Belum ada gelombang terbuka dengan sisa kuota. Kembali ke Portal Status untuk informasi lebih lanjut."
        actionLabel="Kembali ke Portal"
        actionHref="/portal"
      />
    {:else if !isEditable}
      <Alert variant="info" title="Formulir pendaftaran sudah terkunci">
        <div class="flex items-start gap-2">
          <Lock class="mt-0.5 size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span>
            Status pendaftaran Anda saat ini adalah <strong>{initialReg?.status}</strong>. Perubahan
            data hanya dibuka bila panitia meminta koreksi melalui portal.
          </span>
        </div>
      </Alert>
      <Button href="/portal" variant="default">Kembali ke Portal Status</Button>
    {:else}
      {#if initialReg?.status === 'draft' && !waveId}
        <Alert variant="warning" title="Gelombang lama tidak tersedia">
          Pilih gelombang baru di langkah 3 untuk melanjutkan draf {data.bundle.wave?.name}.
        </Alert>
      {/if}
      <nav aria-label="Langkah formulir SPMB" class="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {#each stepList as s}
          <button
            type="button"
            onclick={() => goToStep(s.num)}
            aria-current={step === s.num ? 'step' : undefined}
            class={`flex min-h-12 items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
              step === s.num
                ? 'border-primary bg-primary text-primary-foreground shadow-xs'
                : step > s.num
                  ? 'border-emerald-200 bg-secondary text-secondary-foreground'
                  : 'border-border bg-card text-foreground hover:bg-muted'
            }`}
          >
            <span
              class={`flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                step === s.num
                  ? 'bg-white/20 text-white'
                  : step > s.num
                    ? 'bg-primary text-white'
                    : 'bg-muted text-muted-foreground'
              }`}
            >
              {#if step > s.num}
                <Check class="size-3.5" strokeWidth={2.5} aria-hidden="true" />
              {:else}
                {s.num}
              {/if}
            </span>
            <span class="truncate text-xs font-semibold">{s.title}</span>
          </button>
        {/each}
      </nav>

      {#if form?.error}
        <Alert variant="destructive" title="Periksa data formulir">{form.error}</Alert>
      {/if}

      {#if savedTimestamp && !form?.error}
        <Alert variant="success" title="Draf berhasil disimpan">
          Data tersimpan aman pada pukul {formatSavedClock(savedTimestamp)}.
          {#if registrationNumber}
            Nomor registrasi Anda: <strong>{registrationNumber}</strong>.
          {/if}
        </Alert>
      {/if}

      <form
        bind:this={wizardFormEl}
        method="POST"
        action="?/saveDraft"
        use:enhance={({ submitter, cancel }) => {
          if (savingDraft || submittingFinal) return cancel();
          const isSubmitAction = submitter?.getAttribute('formaction') === '?/submit';
          if (isSubmitAction) submittingFinal = true;
          else savingDraft = true;

          return async ({ result, update }) => {
            try {
              if (result.type === 'success' && result.data) {
                const payload = result.data as {
                  registrationId?: string;
                  registrationNumber?: string;
                  savedAt?: string;
                };
                if (payload.registrationId) registrationId = payload.registrationId;
                if (payload.registrationNumber) registrationNumber = payload.registrationNumber;
                if (payload.savedAt) savedTimestamp = payload.savedAt;
                if (pendingStepAfterDraft) {
                  step = pendingStepAfterDraft;
                  pendingStepAfterDraft = null;
                }
              } else {
                pendingStepAfterDraft = null;
              }

              await update({ reset: false, invalidateAll: false });
            } finally {
              savingDraft = false;
              submittingFinal = false;
            }
          };
        }}
        class="space-y-6"
      >
        <input type="hidden" name="year_id" value={data.waveContext.activeYear?.id} />
        <input type="hidden" name="registration_id" value={registrationId} />

        <div class={step === 1 ? 'block' : 'hidden'}>
          <Card>
            <CardHeader>
              <CardTitle as="h1" class="text-xl">Langkah 1 · Biodata Calon Siswa</CardTitle>
              <CardDescription>
                Isi data sesuai Kartu Keluarga dan Akta Kelahiran calon peserta didik.
              </CardDescription>
            </CardHeader>
            <CardContent class="space-y-4">
              <div class="grid gap-4 sm:grid-cols-2">
                <div class="space-y-1.5 sm:col-span-2">
                  <Label for="spmb-fullname">Nama Lengkap Calon Siswa</Label>
                  <Input id="spmb-fullname" name="full_name" bind:value={fullName} required />
                </div>
                <div class="space-y-1.5">
                  <Label for="spmb-nik">NIK Calon Siswa (16 digit)</Label>
                  <Input id="spmb-nik" name="nik" bind:value={nik} inputmode="numeric" maxlength={16} />
                </div>
                <div class="space-y-1.5">
                  <Label for="spmb-nisn">NISN (Opsional bila belum ada)</Label>
                  <Input id="spmb-nisn" name="nisn" bind:value={nisn} inputmode="numeric" maxlength={10} />
                </div>
                <div class="space-y-1.5">
                  <Label for="spmb-gender">Jenis Kelamin</Label>
                  <select
                    id="spmb-gender"
                    name="gender"
                    bind:value={gender}
                    class="flex min-h-11 w-full rounded-lg border border-input bg-background px-3 text-sm"
                  >
                    <option value="">Pilih jenis kelamin</option>
                    <option value="L">Laki-laki</option>
                    <option value="P">Perempuan</option>
                  </select>
                </div>
                <div class="space-y-1.5">
                  <Label for="spmb-religion">Agama</Label>
                  <Input id="spmb-religion" name="religion" bind:value={religion} />
                </div>
                <div class="space-y-1.5">
                  <Label for="spmb-bplace">Tempat Lahir</Label>
                  <Input id="spmb-bplace" name="birth_place" bind:value={birthPlace} />
                </div>
                <div class="space-y-1.5">
                  <Label for="spmb-bdate">Tanggal Lahir</Label>
                  <Input id="spmb-bdate" name="birth_date" type="date" bind:value={birthDate} />
                </div>
              </div>

              <div class="space-y-1.5">
                <Label for="spmb-address">Alamat Lengkap (Jalan / RT / RW)</Label>
                <Textarea id="spmb-address" name="address" bind:value={address} rows={2} />
              </div>

              <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div class="space-y-1.5">
                  <Label for="spmb-village">Desa / Kelurahan</Label>
                  <Input id="spmb-village" name="village" bind:value={village} />
                </div>
                <div class="space-y-1.5">
                  <Label for="spmb-district">Kecamatan</Label>
                  <Input id="spmb-district" name="district" bind:value={district} />
                </div>
                <div class="space-y-1.5">
                  <Label for="spmb-city">Kabupaten / Kota</Label>
                  <Input id="spmb-city" name="city" bind:value={city} />
                </div>
                <div class="space-y-1.5">
                  <Label for="spmb-province">Provinsi</Label>
                  <Input id="spmb-province" name="province" bind:value={province} />
                </div>
              </div>

              <div class="grid gap-4 sm:grid-cols-2">
                <div class="space-y-1.5">
                  <Label for="spmb-postal">Kode Pos</Label>
                  <Input id="spmb-postal" name="postal_code" bind:value={postalCode} inputmode="numeric" />
                </div>
                <div class="space-y-1.5">
                  <Label for="spmb-phone">Nomor WhatsApp Utama</Label>
                  <Input id="spmb-phone" name="phone" type="tel" bind:value={phone} placeholder="08xxxxxxxxxx" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div class={step === 2 ? 'block' : 'hidden'}>
          <Card>
            <CardHeader>
              <CardTitle as="h2" class="text-xl">Langkah 2 · Data Orang Tua / Wali</CardTitle>
              <CardDescription>
                Lengkapi biodata ayah, ibu, dan wali (opsional) untuk komunikasi resmi sekolah.
              </CardDescription>
            </CardHeader>
            <CardContent class="space-y-6">
              <div class="space-y-3">
                <h3 class="font-display text-sm font-bold text-primary">Data Ayah Kandung</h3>
                <div class="grid gap-4 sm:grid-cols-2">
                  <div class="space-y-1.5">
                    <Label for="f-name">Nama Ayah</Label>
                    <Input id="f-name" name="father_name" bind:value={fatherName} />
                  </div>
                  <div class="space-y-1.5">
                    <Label for="f-phone">WhatsApp Aktif Ayah</Label>
                    <Input id="f-phone" name="father_phone" type="tel" bind:value={fatherPhone} placeholder="08xxxxxxxxxx" />
                  </div>
                  <div class="space-y-1.5">
                    <Label for="f-occ">Pekerjaan Ayah</Label>
                    <Input id="f-occ" name="father_occupation" bind:value={fatherOccupation} />
                  </div>
                  <div class="space-y-1.5">
                    <Label for="f-inc">Rentang Penghasilan</Label>
                    <Input id="f-inc" name="father_income" bind:value={fatherIncome} placeholder="Contoh: Rp 3 jt - 5 jt" />
                  </div>
                  <input type="hidden" name="father_nik" value={fatherNik} />
                </div>
              </div>

              <div class="space-y-3 border-t border-border pt-5">
                <h3 class="font-display text-sm font-bold text-primary">Data Ibu Kandung</h3>
                <div class="grid gap-4 sm:grid-cols-2">
                  <div class="space-y-1.5">
                    <Label for="m-name">Nama Ibu</Label>
                    <Input id="m-name" name="mother_name" bind:value={motherName} />
                  </div>
                  <div class="space-y-1.5">
                    <Label for="m-phone">WhatsApp Aktif Ibu</Label>
                    <Input id="m-phone" name="mother_phone" type="tel" bind:value={motherPhone} placeholder="08xxxxxxxxxx" />
                  </div>
                  <div class="space-y-1.5">
                    <Label for="m-occ">Pekerjaan Ibu</Label>
                    <Input id="m-occ" name="mother_occupation" bind:value={motherOccupation} />
                  </div>
                  <div class="space-y-1.5">
                    <Label for="m-inc">Rentang Penghasilan</Label>
                    <Input id="m-inc" name="mother_income" bind:value={motherIncome} />
                  </div>
                  <input type="hidden" name="mother_nik" value={motherNik} />
                </div>
              </div>

              <div class="space-y-3 border-t border-border pt-5">
                <h3 class="font-display text-sm font-bold text-muted-foreground">Data Wali (Opsional)</h3>
                <div class="grid gap-4 sm:grid-cols-2">
                  <div class="space-y-1.5">
                    <Label for="g-name">Nama Wali</Label>
                    <Input id="g-name" name="guardian_name" bind:value={guardianName} />
                  </div>
                  <div class="space-y-1.5">
                    <Label for="g-rel">Hubungan dengan Siswa</Label>
                    <Input id="g-rel" name="guardian_relation" bind:value={guardianRelation} />
                  </div>
                  <div class="space-y-1.5">
                    <Label for="g-occ">Pekerjaan Wali</Label>
                    <Input id="g-occ" name="guardian_occupation" bind:value={guardianOccupation} />
                  </div>
                  <div class="space-y-1.5">
                    <Label for="g-phone">WhatsApp Wali</Label>
                    <Input id="g-phone" name="guardian_phone" type="tel" bind:value={guardianPhone} />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div class={step === 3 ? 'block' : 'hidden'}>
          <Card>
            <CardHeader>
              <CardTitle as="h2" class="text-xl">Langkah 3 · Asal Sekolah & Jalur Seleksi</CardTitle>
              <CardDescription>
                Pilih gelombang pendaftaran aktif, jalur seleksi, serta riwayat TK/RA/PAUD asal.
              </CardDescription>
            </CardHeader>
            <CardContent class="space-y-5">
              <div class="space-y-1.5">
                <Label for="spmb-wave">Gelombang Pendaftaran Aktif</Label>
                <select
                  id="spmb-wave"
                  name="wave_id"
                  bind:value={waveId}
                  class="flex min-h-11 w-full rounded-lg border border-input bg-background px-3 text-sm"
                  required
                >
                  {#each data.waveContext.waves as wave}
                    <option value={wave.id}>
                      {wave.name} (Sisa kuota {wave.remainingQuota}/{wave.quota})
                    </option>
                  {/each}
                  {#if initialReg && !data.waveContext.waves.some((w) => w.id === initialReg.wave_id)}
                    <option value="" disabled>Pilih gelombang pengganti</option>
                  {/if}
                </select>
              </div>

              <div class="space-y-2">
                <p class="text-sm font-semibold text-foreground">Pilihan Jalur Seleksi</p>
                <div class="grid gap-3 sm:grid-cols-2">
                  {#each Object.entries(SELECTION_TRACK_META) as [trackKey, meta]}
                    <label
                      class={`flex items-start gap-3 rounded-xl border p-3.5 transition-colors ${
                        track === trackKey
                          ? 'border-primary bg-secondary/60'
                          : 'border-border bg-card hover:bg-muted/40'
                      }`}
                    >
                      <input
                        type="radio"
                        name="track"
                        value={trackKey}
                        bind:group={track}
                        class="mt-1 size-4 accent-primary"
                      />
                      <div>
                        <p class="font-display text-sm font-bold text-foreground">{meta.label}</p>
                        <p class="text-xs text-muted-foreground">{meta.description}</p>
                      </div>
                    </label>
                  {/each}
                </div>
              </div>

              <div class="grid gap-4 sm:grid-cols-2">
                <div class="space-y-1.5">
                  <Label for="spmb-prev">Asal Sekolah (TK / RA / PAUD)</Label>
                  <Input
                    id="spmb-prev"
                    name="previous_school"
                    bind:value={previousSchool}
                    placeholder="Contoh: TK Islam Terpadu..."
                  />
                </div>
                <div class="space-y-1.5">
                  <Label for="spmb-npsn">NPSN Sekolah Asal (Opsional)</Label>
                  <Input id="spmb-npsn" name="previous_school_npsn" bind:value={previousSchoolNpsn} />
                </div>
                <div class="space-y-1.5">
                  <Label for="spmb-grad">Tahun Lulus</Label>
                  <Input id="spmb-grad" name="graduation_year" bind:value={graduationYear} placeholder="2026" inputmode="numeric" />
                </div>
                <div class="space-y-1.5">
                  <Label for="spmb-score">Nilai Rata-rata (Opsional)</Label>
                  <Input id="spmb-score" name="average_score" bind:value={averageScore} inputmode="decimal" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div class={step === 4 ? 'block' : 'hidden'}>
          <Card>
            <CardHeader>
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle as="h2" class="text-xl">Langkah 4 · Unggah Dokumen Privat & Kirim</CardTitle>
                  <CardDescription>
                    Berkas wajib terunggah: {requiredUploadedCount}/{totalRequiredDocs}. Disimpan terenkripsi pada bucket privat.
                  </CardDescription>
                </div>
                {#if initialReg}
                  <StatusBadge status={initialReg.status} />
                {/if}
              </div>
            </CardHeader>
            <CardContent class="space-y-4">
              {#if !registrationId}
                <Alert variant="warning" title="Simpan draf terlebih dahulu">
                  Klik tombol <strong>Simpan Draf</strong> di bawah agar sistem membuat nomor
                  registrasi dan mengaktifkan ruang unggah berkas privat Anda.
                </Alert>
              {:else}
                <div class="space-y-3">
                  {#each SPMB_DOCUMENT_SPECS as spec}
                    <PrivateDocUploader
                      {spec}
                      {registrationId}
                      document={findDoc(spec.type)}
                      editable={isEditable}
                      canDeleteDraft={!initialReg || initialReg.status === 'draft'}
                      onChanged={(updated) => handleDocChange(spec.type, updated)}
                    />
                  {/each}
                </div>
              {/if}
              <p class="text-sm text-muted-foreground">
                Pendaftaran SPMB daring gratis. Daftar ulang dilakukan langsung di sekolah.
              </p>
            </CardContent>
          </Card>
        </div>

        <div class="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
          <div class="flex flex-wrap items-center gap-2">
            {#if step > 1}
              <Button
                type="button"
                variant="outline"
                onclick={() => {
                  step -= 1;
                }}
              >
                <ArrowLeft class="size-4" strokeWidth={1.75} aria-hidden="true" />
                Sebelumnya
              </Button>
            {/if}

            <button
              bind:this={draftTriggerEl}
              type="submit"
              formaction="?/saveDraft"
              disabled={savingDraft || submittingFinal}
              class="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-border bg-secondary px-4 text-sm font-semibold text-secondary-foreground transition-colors hover:bg-emerald-100 disabled:opacity-50"
            >
              <Save class="size-4" strokeWidth={1.75} aria-hidden="true" />
              {savingDraft ? 'Menyimpan...' : 'Simpan Draf'}
            </button>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            {#if step < 4}
              <Button
                type="button"
                variant="default"
                onclick={() => {
                  pendingStepAfterDraft = step + 1;
                  draftTriggerEl?.click();
                }}
                disabled={savingDraft}
              >
                Simpan & Lanjut
                <ArrowRight class="size-4" strokeWidth={1.75} aria-hidden="true" />
              </Button>
            {:else}
              <Button
                type="submit"
                formaction="?/submit"
                variant="cta"
                disabled={submittingFinal || savingDraft || !registrationId}
              >
                <Send class="size-4" strokeWidth={1.75} aria-hidden="true" />
                {submittingFinal
                  ? 'Mengirim Pendaftaran...'
                  : 'Kirim Pendaftaran'}
              </Button>
            {/if}
          </div>
        </div>
      </form>
    {/if}
  </main>
</div>
