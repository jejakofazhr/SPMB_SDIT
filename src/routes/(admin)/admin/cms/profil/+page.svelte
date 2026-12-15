<script lang="ts">
  import { pendingForm } from '#lib/actions/pending-form';
  import { Pencil, Trash2 } from '@lucide/svelte';
  import {
    EmptyState,
    MediaUploader,
    SectionHeader,
    StatusBadge
  } from '#lib/components/shared';
  import { Alert } from '#lib/components/ui/alert';
  import { Badge } from '#lib/components/ui/badge';
  import { Button } from '#lib/components/ui/button';
  import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card';
  import { Input } from '#lib/components/ui/input';
  import { Label } from '#lib/components/ui/label';
  import { Tabs, TabsContent, TabsList, TabsTrigger } from '#lib/components/ui/tabs';
  import { Textarea } from '#lib/components/ui/textarea';
  import type { HeroSlide, Program, Testimonial } from '#lib/types/database.types';
  import type { ActionData, PageData } from './$types';

  interface Props {
    data: PageData;
    form: ActionData;
  }

  let { data, form }: Props = $props();
  let activeTab = $state('profil');

  let schoolName = $state('');
  let tagline = $state('');
  let principalName = $state('');
  let principalTitle = $state('Kepala Sekolah');
  let principalPhotoUrl = $state('');
  let principalQuote = $state('');
  let principalMessage = $state('');
  let showPrincipalMessage = $state(false);
  let vision = $state('');
  let missionsText = $state('');
  let npsn = $state('');
  let accreditation = $state('');
  let curriculum = $state('');
  let facilitiesLines = $state('');
  let statsLines = $state('');

  $effect(() => {
    const s = data.settings;
    schoolName = s.schoolName;
    tagline = s.tagline;
    principalName = s.principalName;
    principalTitle = s.principalTitle;
    principalPhotoUrl = s.principalPhotoUrl ?? '';
    principalQuote = s.principalQuote;
    principalMessage = s.principalMessage;
    showPrincipalMessage = s.showPrincipalMessage;
    vision = s.schoolProfile.vision;
    missionsText = s.schoolProfile.missions.join('\n');
    npsn = s.schoolProfile.npsn;
    accreditation = s.schoolProfile.accreditation;
    curriculum = s.schoolProfile.curriculum;
    facilitiesLines = s.schoolProfile.facilities
      .map((f) => [f.title, f.description, f.image_url ?? ''].filter(Boolean).join(' | '))
      .join('\n');
    statsLines = s.stats.map((st) => `${st.label} | ${st.value} | ${st.icon}`).join('\n');
  });

  let editingSlide = $state<HeroSlide | null>(null);
  let slideImageUrl = $state('');

  let editingProgram = $state<Program | null>(null);
  let editingTestimonial = $state<Testimonial | null>(null);

  function startEditSlide(slide: HeroSlide) {
    editingSlide = slide;
    slideImageUrl = slide.image_url;
  }

  function resetSlideForm() {
    editingSlide = null;
    slideImageUrl = '';
  }
</script>

<svelte:head>
  <title>Beranda & Profil Sekolah | Admin CMS</title>
</svelte:head>

<div class="mx-auto max-w-6xl space-y-6">
  <SectionHeader
    eyebrow="CMS Profil & Publikasi"
    headingLevel="h1"
    title="Beranda & Profil Sekolah"
    actionLabel="Lihat /profil"
    actionHref="/profil"
  />

  {#if form?.success}
    <Alert variant="success" title="Perubahan disimpan">{form.success}</Alert>
  {/if}
  {#if form?.error}
    <Alert variant="destructive" title="Gagal menyimpan">{form.error}</Alert>
  {/if}

  <Tabs bind:value={activeTab}>
    <TabsList>
      <TabsTrigger value="profil">Profil & Sambutan</TabsTrigger>
      <TabsTrigger value="hero">Hero Slider ({data.heroSlides.length})</TabsTrigger>
      <TabsTrigger value="programs">Program Unggulan ({data.programs.length})</TabsTrigger>
      <TabsTrigger value="stats">Statistik & Testimoni</TabsTrigger>
    </TabsList>

    <TabsContent value="profil" class="mt-6">
      <div class="grid gap-6 xl:grid-cols-[1.35fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Form Profil Kelembagaan & Sambutan</CardTitle>
            <CardDescription>
              Disimpan pada tabel <code>site_settings</code> dan langsung tampil di Beranda dan
              <code>/profil</code>.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form method="POST" action="?/saveProfile" use:pendingForm class="space-y-4">
              <div class="grid gap-4 sm:grid-cols-2">
                <div class="space-y-1.5">
                  <Label for="prof-name">Nama Sekolah</Label>
                  <Input id="prof-name" name="school_name" bind:value={schoolName} required />
                </div>
                <div class="space-y-1.5">
                  <Label for="prof-tagline">Tagline Singkat</Label>
                  <Input id="prof-tagline" name="tagline" bind:value={tagline} />
                </div>
              </div>

              <div class="space-y-1.5">
                <Label for="prof-vision">Visi Sekolah</Label>
                <Textarea id="prof-vision" name="vision" bind:value={vision} rows={3} />
              </div>

              <div class="space-y-1.5">
                <Label for="prof-missions">Misi Sekolah (1 baris untuk 1 poin misi)</Label>
                <Textarea
                  id="prof-missions"
                  name="missions_text"
                  bind:value={missionsText}
                  rows={4}
                  placeholder="Menyelenggarakan pendidikan berkarakter Islami..."
                />
              </div>

              <div class="grid gap-4 sm:grid-cols-3">
                <div class="space-y-1.5">
                  <Label for="prof-npsn">NPSN</Label>
                  <Input id="prof-npsn" name="npsn" bind:value={npsn} />
                </div>
                <div class="space-y-1.5">
                  <Label for="prof-akred">Akreditasi</Label>
                  <Input id="prof-akred" name="accreditation" bind:value={accreditation} placeholder="A (Unggul)" />
                </div>
                <div class="space-y-1.5">
                  <Label for="prof-kurikulum">Kurikulum</Label>
                  <Input id="prof-kurikulum" name="curriculum" bind:value={curriculum} />
                </div>
              </div>

              <div class="space-y-1.5">
                <Label for="prof-facilities">
                  Fasilitas Sekolah (1 baris: Judul | Deskripsi | URL Foto opsional)
                </Label>
                <Textarea
                  id="prof-facilities"
                  name="facilities_json"
                  bind:value={facilitiesLines}
                  rows={4}
                  placeholder="Masjid & Ruang Tahfidz | Pusat shalat berjamaah dan halaqah tahfidz"
                />
              </div>

              <div class="space-y-4 border-t border-border pt-4">
                <div class="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-border bg-muted/50 p-4">
                  <div class="space-y-1">
                    <p class="font-display text-sm font-bold text-foreground">
                      Bagian Sambutan Kepala Sekolah di Beranda
                    </p>
                    <p class="text-xs leading-relaxed text-muted-foreground">
                      Jika dinonaktifkan, blok sambutan tidak ditampilkan di halaman Beranda.
                      Aktifkan kembali kapan saja setelah nama atau isi sambutan siap dipublikasikan.
                    </p>
                  </div>
                  <label class="inline-flex min-h-10 shrink-0 items-center gap-2.5 rounded-lg border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground">
                    <input
                      type="checkbox"
                      name="show_principal_message"
                      bind:checked={showPrincipalMessage}
                      class="size-4 accent-primary"
                    />
                    <span>{showPrincipalMessage ? 'Tampilkan di Beranda' : 'Disembunyikan'}</span>
                  </label>
                </div>

                <div class="grid gap-4 sm:grid-cols-2">
                  <div class="space-y-1.5">
                    <Label for="prof-principal">Nama Kepala Sekolah</Label>
                    <Input id="prof-principal" name="principal_name" bind:value={principalName} />
                  </div>
                  <div class="space-y-1.5">
                    <Label for="prof-ptitle">Jabatan</Label>
                    <Input id="prof-ptitle" name="principal_title" bind:value={principalTitle} />
                  </div>
                </div>
              </div>

              <div class="space-y-2">
                <Label for="prof-pphoto">URL Foto Kepala Sekolah</Label>
                <Input id="prof-pphoto" name="principal_photo_url" bind:value={principalPhotoUrl} />
                <MediaUploader
                  folder="principal"
                  label="Unggah Foto Kepala Sekolah"
                  currentUrl={principalPhotoUrl}
                  onUploaded={(info) => {
                    principalPhotoUrl = info.publicUrl;
                  }}
                />
              </div>

              <div class="space-y-1.5">
                <Label for="prof-quote">Kutipan Singkat Kepala Sekolah</Label>
                <Input id="prof-quote" name="principal_quote" bind:value={principalQuote} />
              </div>

              <div class="space-y-1.5">
                <Label for="prof-msg">Isi Sambutan Kepala Sekolah</Label>
                <Textarea id="prof-msg" name="principal_message" bind:value={principalMessage} rows={4} />
              </div>

              <Button type="submit" pendingLabel="Menyimpan…">Simpan Profil & Sambutan</Button>
            </form>
          </CardContent>
        </Card>

        <Card class="h-fit">
          <CardHeader>
            <CardTitle>Pratinjau Langsung Kartu Visi</CardTitle>
          </CardHeader>
          <CardContent class="space-y-4">
            <div class="rounded-2xl bg-[#0a362c] p-6 text-white">
              <p class="text-[11px] font-semibold uppercase tracking-[0.08em] text-amber-300">
                Visi Sekolah
              </p>
              <p class="mt-2 font-display text-lg font-bold leading-snug">
                {vision || 'Visi resmi sekolah akan tampil di sini.'}
              </p>
              <div class="mt-5 grid grid-cols-3 gap-2 border-t border-white/15 pt-4 text-[11px]">
                <div>
                  <p class="text-emerald-200/75">NPSN</p>
                  <p class="font-semibold">{npsn || '[REAL DATA]'}</p>
                </div>
                <div>
                  <p class="text-emerald-200/75">Akreditasi</p>
                  <p class="font-semibold">{accreditation || '[REAL DATA]'}</p>
                </div>
                <div>
                  <p class="text-emerald-200/75">Kurikulum</p>
                  <p class="font-semibold">{curriculum || '[REAL DATA]'}</p>
                </div>
              </div>
            </div>

            <div class="rounded-xl border border-border bg-muted/60 p-4 text-sm">
              <div class="flex items-center justify-between gap-2">
                <p class="font-display font-bold text-foreground">
                  {principalName || 'Sambutan Kepala Sekolah'}
                </p>
                <Badge variant={showPrincipalMessage ? 'secondary' : 'outline'}>
                  {showPrincipalMessage ? 'Ditampilkan' : 'Disembunyikan'}
                </Badge>
              </div>
              {#if principalName || principalQuote}
                <p class="mt-0.5 text-xs text-primary">{principalTitle}</p>
                {#if principalQuote}
                  <p class="mt-2 text-xs text-muted-foreground">"{principalQuote}"</p>
                {/if}
              {:else}
                <p class="mt-1.5 text-xs text-muted-foreground">
                  Saat ini tidak tampil di Beranda. Centang opsi tampilkan di formulir untuk mengaktifkan.
                </p>
              {/if}
            </div>
          </CardContent>
        </Card>
      </div>
    </TabsContent>

    <TabsContent value="hero" class="mt-6 space-y-6">
      <div class="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
        <Card>
          <CardHeader>
            <CardTitle>{editingSlide ? 'Sunting Hero Slide' : 'Tambah Hero Slide Baru'}</CardTitle>
          </CardHeader>
          <CardContent>
            <form method="POST" action="?/saveSlide" use:pendingForm class="space-y-4">
              <input type="hidden" name="id" value={editingSlide?.id ?? ''} />
              <div class="space-y-1.5">
                <Label for="slide-eyebrow">Label Eyebrow</Label>
                <Input id="slide-eyebrow" name="eyebrow" value={editingSlide?.eyebrow ?? ''} />
              </div>
              <div class="space-y-1.5">
                <Label for="slide-title">Judul Utama Slide</Label>
                <Input id="slide-title" name="title" value={editingSlide?.title ?? ''} required />
              </div>
              <div class="space-y-1.5">
                <Label for="slide-sub">Subjudul</Label>
                <Textarea id="slide-sub" name="subtitle" value={editingSlide?.subtitle ?? ''} rows={2} />
              </div>
              <div class="space-y-2">
                <Label for="slide-img">URL Gambar Hero (16:9)</Label>
                <Input id="slide-img" name="image_url" bind:value={slideImageUrl} required />
                <MediaUploader
                  folder="hero"
                  label="Unggah Banner Hero"
                  currentUrl={slideImageUrl}
                  onUploaded={(info) => {
                    slideImageUrl = info.publicUrl;
                  }}
                />
              </div>
              <div class="grid gap-3 sm:grid-cols-2">
                <div class="space-y-1.5">
                  <Label for="slide-cta1">Label Tombol Utama</Label>
                  <Input id="slide-cta1" name="primary_cta_label" value={editingSlide?.primary_cta_label ?? ''} placeholder="Daftar SPMB" />
                </div>
                <div class="space-y-1.5">
                  <Label for="slide-cta1-url">Tautan Tombol Utama</Label>
                  <Input id="slide-cta1-url" name="primary_cta_url" value={editingSlide?.primary_cta_url ?? ''} placeholder="/spmb" />
                </div>
              </div>
              <div class="grid gap-3 sm:grid-cols-2">
                <div class="space-y-1.5">
                  <Label for="slide-order">Urutan</Label>
                  <Input id="slide-order" name="sort_order" type="number" value={editingSlide?.sort_order ?? 0} />
                </div>
                <label class="flex items-center gap-2 pt-7 text-sm font-medium text-foreground">
                  <input type="checkbox" name="is_active" checked={editingSlide ? editingSlide.is_active : true} class="size-4 accent-primary" />
                  Tampilkan aktif
                </label>
              </div>
              <div class="flex flex-wrap gap-2">
                <Button type="submit" pendingLabel="Menyimpan…">{editingSlide ? 'Perbarui Slide' : 'Simpan Slide'}</Button>
                {#if editingSlide}
                  <Button type="button" variant="outline" onclick={resetSlideForm}>Batal</Button>
                {/if}
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Daftar Hero Slide</CardTitle>
          </CardHeader>
          <CardContent class="space-y-3">
            {#if data.heroSlides.length > 0}
              {#each data.heroSlides as slide}
                <div class="flex items-center justify-between gap-3 rounded-xl border border-border p-3.5">
                  <div class="min-w-0">
                    <div class="flex items-center gap-2">
                      <Badge variant={slide.is_active ? 'secondary' : 'outline'}>
                        {slide.is_active ? 'Aktif' : 'Nonaktif'}
                      </Badge>
                      <span class="text-xs text-muted-foreground">Urutan #{slide.sort_order}</span>
                    </div>
                    <p class="mt-1 truncate font-display text-sm font-bold text-foreground">
                      {slide.title}
                    </p>
                  </div>
                  <div class="flex shrink-0 items-center gap-1.5">
                    <Button type="button" variant="outline" size="sm" onclick={() => startEditSlide(slide)}>
                      <Pencil class="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                      Sunting
                    </Button>
                    <form method="POST" action="?/deleteSlide" use:pendingForm>
                      <input type="hidden" name="id" value={slide.id} />
                      <Button type="submit" pendingLabel="Menghapus…" variant="destructive" size="sm" aria-label={`Hapus slide ${slide.title}`}>
                        <Trash2 class="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                      </Button>
                    </form>
                  </div>
                </div>
              {/each}
            {:else}
              <EmptyState variant="empty" title="Belum ada Hero Slide" description="Tambahkan slide pertama untuk mengisi banner Beranda." />
            {/if}
          </CardContent>
        </Card>
      </div>
    </TabsContent>

    <TabsContent value="programs" class="mt-6">
      <div class="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
        <Card>
          <CardHeader>
            <CardTitle>{editingProgram ? 'Sunting Program Unggulan' : 'Tambah Program Unggulan'}</CardTitle>
          </CardHeader>
          <CardContent>
            <form method="POST" action="?/saveProgram" use:pendingForm class="space-y-4">
              <input type="hidden" name="id" value={editingProgram?.id ?? ''} />
              <div class="space-y-1.5">
                <Label for="prog-title">Nama Program</Label>
                <Input id="prog-title" name="title" value={editingProgram?.title ?? ''} required />
              </div>
              <div class="space-y-1.5">
                <Label for="prog-desc">Deskripsi</Label>
                <Textarea id="prog-desc" name="description" value={editingProgram?.description ?? ''} rows={3} required />
              </div>
              <div class="grid gap-3 sm:grid-cols-2">
                <div class="space-y-1.5">
                  <Label for="prog-theme">Tema Warna Ikon</Label>
                  <select
                    id="prog-theme"
                    name="icon_theme"
                    value={editingProgram?.icon_theme ?? 'emerald'}
                    class="flex min-h-11 w-full rounded-lg border border-input bg-background px-3 text-sm"
                  >
                    <option value="emerald">Emerald</option>
                    <option value="amber">Amber</option>
                    <option value="teal">Teal</option>
                    <option value="sky">Sky</option>
                  </select>
                </div>
                <div class="space-y-1.5">
                  <Label for="prog-order">Urutan</Label>
                  <Input id="prog-order" name="sort_order" type="number" value={editingProgram?.sort_order ?? 0} />
                </div>
              </div>
              <label class="flex items-center gap-2 text-sm font-medium text-foreground">
                <input type="checkbox" name="is_active" checked={editingProgram ? editingProgram.is_active : true} class="size-4 accent-primary" />
                Aktif di Beranda
              </label>
              <div class="flex gap-2">
                <Button type="submit" pendingLabel="Menyimpan…">{editingProgram ? 'Perbarui Program' : 'Simpan Program'}</Button>
                {#if editingProgram}
                  <Button type="button" variant="outline" onclick={() => { editingProgram = null; }}>Batal</Button>
                {/if}
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Daftar Program Unggulan</CardTitle></CardHeader>
          <CardContent class="space-y-3">
            {#if data.programs.length > 0}
              {#each data.programs as prog}
                <div class="flex items-center justify-between gap-3 rounded-xl border border-border p-3.5">
                  <div class="min-w-0">
                    <p class="font-display text-sm font-bold text-foreground">{prog.title}</p>
                    <p class="line-clamp-2 text-xs text-muted-foreground">{prog.description}</p>
                  </div>
                  <div class="flex shrink-0 gap-1.5">
                    <Button type="button" variant="outline" size="sm" onclick={() => { editingProgram = prog; }}>Sunting</Button>
                    <form method="POST" action="?/deleteProgram" use:pendingForm>
                      <input type="hidden" name="id" value={prog.id} />
                      <Button type="submit" pendingLabel="Menghapus…" variant="destructive" size="sm" aria-label={`Hapus program ${prog.title}`}>
                        <Trash2 class="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                      </Button>
                    </form>
                  </div>
                </div>
              {/each}
            {:else}
              <EmptyState variant="empty" title="Belum ada program unggulan" />
            {/if}
          </CardContent>
        </Card>
      </div>
    </TabsContent>

    <TabsContent value="stats" class="mt-6 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Pita Statistik Sekolah (Data Nyata)</CardTitle>
          <CardDescription>
            Kosongkan jika belum ada angka resmi. Format 1 baris: <code>Label | Nilai | Ikon</code>.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form method="POST" action="?/saveStats" use:pendingForm class="space-y-4">
            <Label for="stats-lines">Daftar Statistik</Label>
            <Textarea
              id="stats-lines"
              name="stats_lines"
              bind:value={statsLines}
              rows={4}
              placeholder="Siswa Aktif | 420 | users"
            />
            <Button type="submit" pendingLabel="Menyimpan…">Simpan Statistik</Button>
          </form>
        </CardContent>
      </Card>

      <div class="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
        <Card>
          <CardHeader>
            <CardTitle>{editingTestimonial ? 'Sunting Testimoni' : 'Tambah Testimoni Terverifikasi'}</CardTitle>
          </CardHeader>
          <CardContent>
            <form method="POST" action="?/saveTestimonial" use:pendingForm class="space-y-4">
              <input type="hidden" name="id" value={editingTestimonial?.id ?? ''} />
              <div class="grid gap-3 sm:grid-cols-2">
                <div class="space-y-1.5">
                  <Label for="testi-name">Nama Pemberi Testimoni</Label>
                  <Input id="testi-name" name="author_name" value={editingTestimonial?.author_name ?? ''} required />
                </div>
                <div class="space-y-1.5">
                  <Label for="testi-role">Peran</Label>
                  <select
                    id="testi-role"
                    name="author_role"
                    value={editingTestimonial?.author_role ?? 'Orang Tua Siswa'}
                    class="flex min-h-11 w-full rounded-lg border border-input bg-background px-3 text-sm"
                  >
                    <option value="Orang Tua Siswa">Orang Tua Siswa</option>
                    <option value="Alumni">Alumni</option>
                    <option value="Siswa">Siswa</option>
                  </select>
                </div>
              </div>
              <div class="grid gap-3 sm:grid-cols-2">
                <div class="space-y-1.5">
                  <Label for="testi-rating">Rating (1-5)</Label>
                  <Input id="testi-rating" name="rating" type="number" min="1" max="5" value={editingTestimonial?.rating ?? 5} />
                </div>
                <div class="space-y-1.5">
                  <Label for="testi-status">Status</Label>
                  <select
                    id="testi-status"
                    name="status"
                    value={editingTestimonial?.status ?? 'published'}
                    class="flex min-h-11 w-full rounded-lg border border-input bg-background px-3 text-sm"
                  >
                    <option value="published">Dipublikasikan</option>
                    <option value="draft">Draf</option>
                    <option value="archived">Diarsipkan</option>
                  </select>
                </div>
              </div>
              <div class="space-y-1.5">
                <Label for="testi-content">Isi Testimoni</Label>
                <Textarea id="testi-content" name="content" value={editingTestimonial?.content ?? ''} rows={3} required />
              </div>
              <label class="flex items-center gap-2 text-sm font-medium text-foreground">
                <input type="checkbox" name="is_featured" checked={editingTestimonial ? editingTestimonial.is_featured : true} class="size-4 accent-primary" />
                Tampilkan di Beranda
              </label>
              <div class="flex gap-2">
                <Button type="submit" pendingLabel="Menyimpan…">{editingTestimonial ? 'Perbarui Testimoni' : 'Simpan Testimoni'}</Button>
                {#if editingTestimonial}
                  <Button type="button" variant="outline" onclick={() => { editingTestimonial = null; }}>Batal</Button>
                {/if}
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Daftar Testimoni</CardTitle></CardHeader>
          <CardContent class="space-y-3">
            {#if data.testimonials.length > 0}
              {#each data.testimonials as item}
                <div class="flex items-start justify-between gap-3 rounded-xl border border-border p-3.5">
                  <div class="min-w-0 space-y-1">
                    <div class="flex items-center gap-2">
                      <StatusBadge status={item.status} showDot={false} />
                      <span class="text-xs text-muted-foreground">{item.author_role}</span>
                    </div>
                    <p class="font-display text-sm font-bold text-foreground">{item.author_name}</p>
                    <p class="line-clamp-2 text-xs text-muted-foreground">"{item.content}"</p>
                  </div>
                  <div class="flex shrink-0 gap-1.5">
                    <Button type="button" variant="outline" size="sm" onclick={() => { editingTestimonial = item; }}>Sunting</Button>
                    <form method="POST" action="?/deleteTestimonial" use:pendingForm>
                      <input type="hidden" name="id" value={item.id} />
                      <Button type="submit" pendingLabel="Menghapus…" variant="destructive" size="sm" aria-label={`Hapus testimoni ${item.author_name}`}>
                        <Trash2 class="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                      </Button>
                    </form>
                  </div>
                </div>
              {/each}
            {:else}
              <EmptyState variant="empty" title="Belum ada testimoni" />
            {/if}
          </CardContent>
        </Card>
      </div>
    </TabsContent>
  </Tabs>
</div>
