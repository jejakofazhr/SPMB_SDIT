<script lang="ts">
  import {
    Award,
    BookOpen,
    CalendarDays,
    Clock,
    MapPin,
    Quote,
    Trophy,
    Users
  } from '@lucide/svelte';
  import { reveal } from '#lib/actions/reveal';
  import { HeroSlider } from '#lib/components/modules/public';
  import {
    EmptyState,
    LiteYouTube,
    SectionHeader,
    SmartImage,
    StatCard,
    StatusBadge
  } from '#lib/components/shared';
  import { Badge } from '#lib/components/ui/badge';
  import { Button } from '#lib/components/ui/button';
  import { Card, CardContent } from '#lib/components/ui/card';
  import { Tabs, TabsContent, TabsList, TabsTrigger } from '#lib/components/ui/tabs';
  import { formatAgendaBadge, formatDateID } from '#lib/utils/format';
  import { extractYouTubeVideoId } from '#lib/utils/slug';
  import type { PageData } from './$types';

  interface Props {
    data: PageData;
  }

  let { data }: Props = $props();
  let galleryTab = $state('photo');

  const photoItems = $derived(data.home.galleries.filter((item) => item.type === 'photo'));
  const videoItems = $derived(data.home.galleries.filter((item) => item.type === 'video'));
  const showPrincipalSection = $derived(
    data.settings.showPrincipalMessage &&
      Boolean(data.settings.principalName || data.settings.principalMessage)
  );

  const themeToneClass: Record<string, string> = {
    emerald: 'border-emerald-100 bg-emerald-50 text-emerald-700',
    amber: 'border-amber-100 bg-amber-50 text-amber-700',
    teal: 'border-teal-100 bg-teal-50 text-teal-700',
    sky: 'border-sky-100 bg-sky-50 text-sky-700'
  };
</script>

<svelte:head>
  <title>{data.settings.schoolName} | Portal Profil Sekolah & SPMB</title>
  <meta
    name="description"
    content={data.settings.tagline || `Portal resmi profil sekolah dan SPMB daring ${data.settings.schoolName}.`}
  />
</svelte:head>

<HeroSlider
  slides={data.home.heroSlides}
  settings={data.settings}
  activeYear={data.home.activeYear}
  activeWave={data.home.activeWave}
/>

{#if showPrincipalSection}
  <section class="bg-background py-16 lg:py-20">
    <div use:reveal class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div class="grid items-center gap-8 lg:grid-cols-[340px_1fr] lg:gap-12">
        <SmartImage
          src={data.settings.principalPhotoUrl}
          alt={data.settings.principalName || 'Kepala Sekolah'}
          width={400}
          height={500}
          aspectClass="aspect-[4/5]"
          fallbackLabel="[Foto Kepala Sekolah · 4:5]"
          class="mx-auto w-full max-w-xs lg:max-w-none"
        />

        <div class="space-y-4">
          <p class="text-xs font-semibold uppercase tracking-[0.08em] text-primary">
            Sambutan Pimpinan Sekolah
          </p>
          <h2 class="font-display text-2xl font-bold leading-tight text-foreground sm:text-3xl">
            {data.settings.principalName || 'Kepala Sekolah'}
          </h2>
          <p class="text-sm font-semibold text-primary">{data.settings.principalTitle}</p>

          {#if data.settings.principalQuote}
            <blockquote class="rounded-xl border border-emerald-200 bg-secondary/70 p-4 text-sm font-medium text-secondary-foreground">
              <Quote class="mb-1.5 size-4 text-primary" strokeWidth={1.75} aria-hidden="true" />
              "{data.settings.principalQuote}"
            </blockquote>
          {/if}

          {#if data.settings.principalMessage}
            <p class="whitespace-pre-line text-[15px] leading-relaxed text-muted-foreground">
              {data.settings.principalMessage}
            </p>
          {/if}

          <div class="flex flex-wrap gap-3 pt-2">
            <Button href="/profil" variant="default">Profil & Visi Misi</Button>
            <Button href="/guru" variant="outline">Direktori Guru & Staf</Button>
          </div>
        </div>
      </div>
    </div>
  </section>
{/if}

<section class="section-defer bg-muted py-16 lg:py-20">
  <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
    <div use:reveal>
      <SectionHeader
        eyebrow="Informasi Terkini"
        title="Berita Terbaru & Agenda Sekolah"
        subtitle="Kabar kegiatan siswa, pengumuman resmi, dan jadwal agenda mendatang."
        actionLabel="Semua Berita"
        actionHref="/berita"
        class="mb-10"
      />
    </div>

    <div class="grid gap-8 lg:grid-cols-[1.6fr_1fr]">
      <div>
        {#if data.home.posts.length > 0}
          <div class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {#each data.home.posts as post, idx}
              <div use:reveal={{ delay: Math.min(idx * 45, 180) }} class="flex">
                <Card class="group flex w-full flex-col overflow-hidden transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-sm">
                  <a href={`/berita/${post.slug}`} class="block">
                    <SmartImage
                      src={post.cover_image_url}
                      alt={post.title}
                      aspectClass="aspect-[4/3]"
                      fallbackLabel="[Foto Berita · 4:3]"
                      zoomOnHover
                      class="rounded-none border-0 border-b border-border"
                    />
                  </a>
                  <CardContent class="flex flex-1 flex-col gap-2.5 p-5">
                    <div class="flex items-center justify-between gap-2 text-xs">
                      <Badge variant="secondary">{post.category}</Badge>
                      {#if post.published_at}
                        <span class="text-muted-foreground tabular-nums">
                          {formatDateID(post.published_at)}
                        </span>
                      {/if}
                    </div>
                    <h3 class="font-display text-base font-bold leading-snug text-foreground">
                      <a href={`/berita/${post.slug}`} class="hover:text-primary hover:underline">
                        {post.title}
                      </a>
                    </h3>
                    {#if post.excerpt}
                      <p class="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                        {post.excerpt}
                      </p>
                    {/if}
                  </CardContent>
                </Card>
              </div>
            {/each}
          </div>
        {:else}
          <EmptyState
            variant="empty"
            title="Belum ada berita yang dipublikasikan"
            description="Artikel dan pengumuman sekolah akan tampil di sini setelah diterbitkan melalui CMS Berita."
            actionLabel="Buka Arsip Berita"
            actionHref="/berita"
          />
        {/if}
      </div>

      <Card class="h-fit">
        <CardContent class="space-y-4 p-6">
          <div class="flex items-center justify-between gap-2">
            <div>
              <p class="text-xs font-semibold uppercase tracking-[0.08em] text-primary">Kalender</p>
              <h3 class="font-display text-lg font-bold text-foreground">Agenda Mendatang</h3>
            </div>
            <Button href="/agendas" variant="ghost" size="sm">Lihat Semua</Button>
          </div>

          {#if data.home.agendas.length > 0}
            <ul class="space-y-3">
              {#each data.home.agendas as agenda}
                {@const dateBadge = formatAgendaBadge(agenda.start_at)}
                <li class="flex items-start gap-3.5 rounded-xl border border-border bg-muted/40 p-3.5">
                  <div class="flex w-13 shrink-0 flex-col items-center justify-center rounded-lg bg-primary py-2 text-white">
                    <span class="font-display text-lg font-extrabold leading-none tabular-nums">
                      {dateBadge.day}
                    </span>
                    <span class="mt-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-100">
                      {dateBadge.month}
                    </span>
                  </div>
                  <div class="min-w-0 flex-1 space-y-1">
                    <div class="flex flex-wrap items-center gap-2">
                      <StatusBadge status={agenda.status} showDot={false} />
                    </div>
                    <p class="font-display text-sm font-bold leading-snug text-foreground">
                      {agenda.title}
                    </p>
                    {#if agenda.location}
                      <p class="flex items-center gap-1 text-xs text-muted-foreground">
                        <MapPin class="size-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                        <span class="truncate">{agenda.location}</span>
                      </p>
                    {/if}
                  </div>
                </li>
              {/each}
            </ul>
          {:else}
            <EmptyState
              variant="empty"
              title="Belum ada agenda aktif"
              description="Jadwal kegiatan sekolah terbaru akan tampil di widget ini."
            />
          {/if}
        </CardContent>
      </Card>
    </div>
  </div>
</section>

{#if data.home.programs.length > 0}
  <section class="section-defer bg-background py-16 lg:py-20">
    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div use:reveal>
        <SectionHeader
          eyebrow="Kurikulum & Pembinaan"
          title="Program Unggulan Sekolah"
          subtitle="Program inti yang membentuk karakter Islami, literasi, dan kemandirian peserta didik."
          class="mb-10"
        />
      </div>

      <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {#each data.home.programs as program, idx}
          <div use:reveal={{ delay: Math.min(idx * 45, 180) }}>
            <Card class="h-full p-6 transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-sm">
              <div
                class={`mb-4 flex size-12 items-center justify-center rounded-xl border ${
                  themeToneClass[program.icon_theme] ?? themeToneClass.emerald
                }`}
              >
                <BookOpen class="size-6" strokeWidth={1.75} aria-hidden="true" />
              </div>
              <h3 class="font-display text-lg font-bold text-foreground">{program.title}</h3>
              <p class="mt-2 text-sm leading-relaxed text-muted-foreground">{program.description}</p>
            </Card>
          </div>
        {/each}
      </div>
    </div>
  </section>
{/if}

{#if data.settings.stats.length > 0}
  <section class="section-defer bg-brand-band py-14 text-white">
    <div use:reveal class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {#each data.settings.stats as stat}
          <StatCard variant="band" label={stat.label} value={stat.value} icon={Users} />
        {/each}
      </div>
    </div>
  </section>
{/if}

<section class="section-defer bg-background py-16 lg:py-20">
  <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
    <div use:reveal>
      <SectionHeader
        eyebrow="Capaian Peserta Didik"
        title="Prestasi Membanggakan"
        subtitle="Dokumentasi prestasi akademik, tahfidz, dan kompetisi non-akademik siswa."
        actionLabel="Semua Prestasi"
        actionHref="/prestasi"
        class="mb-10"
      />
    </div>

    {#if data.home.achievements.length > 0}
      <div class="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {#each data.home.achievements as item, idx}
          <div use:reveal={{ delay: Math.min(idx * 45, 180) }}>
            <Card class="group h-full overflow-hidden transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-sm">
              <SmartImage
                src={item.image_url}
                alt={item.title}
                aspectClass="aspect-[4/3]"
                fallbackLabel="[Foto Prestasi · 4:3]"
                zoomOnHover
                class="rounded-none border-0 border-b border-border"
              />
              <CardContent class="space-y-2 p-5">
                <div class="flex flex-wrap items-center gap-1.5">
                  <Badge variant="accent">{item.rank_badge}</Badge>
                  <Badge variant="outline">{item.level}</Badge>
                </div>
                <h3 class="font-display text-base font-bold leading-snug text-foreground">
                  {item.title}
                </h3>
                {#if item.student_or_team}
                  <p class="text-xs font-medium text-primary">{item.student_or_team}</p>
                {/if}
                <p class="text-xs text-muted-foreground tabular-nums">
                  {formatDateID(item.achieved_at)}
                </p>
              </CardContent>
            </Card>
          </div>
        {/each}
      </div>
    {:else}
      <EmptyState
        variant="empty"
        title="Belum ada data prestasi dipublikasikan"
        description="Capaian lomba dan penghargaan siswa dapat ditambahkan melalui menu Prestasi & Ekskul di Panel Admin."
        actionLabel="Halaman Prestasi"
        actionHref="/prestasi"
      />
    {/if}
  </div>
</section>

{#if data.home.extracurriculars.length > 0}
  <section class="section-defer bg-muted py-16 lg:py-20">
    <div use:reveal class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <SectionHeader
        eyebrow="Pengembangan Bakat"
        title="Ekstrakurikuler Sekolah"
        subtitle="Wadah penyaluran minat, seni, olahraga, dan kepemimpinan siswa."
        actionLabel="Semua Ekskul"
        actionHref="/ekstrakurikuler"
        class="mb-10"
      />

      <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {#each data.home.extracurriculars as ekskul}
          <Card class="p-5">
            <div class="flex items-start gap-4">
              <div
                class={`flex size-12 shrink-0 items-center justify-center rounded-xl border ${
                  themeToneClass[ekskul.icon_theme] ?? themeToneClass.emerald
                }`}
              >
                <Trophy class="size-5" strokeWidth={1.75} aria-hidden="true" />
              </div>
              <div class="min-w-0 space-y-1">
                <h3 class="font-display text-base font-bold text-foreground">{ekskul.name}</h3>
                {#if ekskul.schedule}
                  <p class="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Clock class="size-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                    <span>{ekskul.schedule}</span>
                  </p>
                {/if}
                {#if ekskul.coach_name}
                  <p class="text-xs font-medium text-primary">Pembina: {ekskul.coach_name}</p>
                {/if}
              </div>
            </div>
          </Card>
        {/each}
      </div>
    </div>
  </section>
{/if}

<section class="section-defer bg-background py-16 lg:py-20">
  <div use:reveal class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
    <SectionHeader
      eyebrow="Dokumentasi Kegiatan"
      title="Galeri Foto & Video"
      subtitle="Cuplikan aktivitas belajar, pembiasaan ibadah, dan momen penting sekolah."
      actionLabel="Buka Galeri Lengkap"
      actionHref="/galeri"
      class="mb-8"
    />

    <Tabs bind:value={galleryTab}>
      <TabsList>
        <TabsTrigger value="photo">Foto ({photoItems.length})</TabsTrigger>
        <TabsTrigger value="video">Video ({videoItems.length})</TabsTrigger>
      </TabsList>

      <TabsContent value="photo">
        {#if photoItems.length > 0}
          <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {#each photoItems.slice(0, 4) as item}
              <Card class="group overflow-hidden transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-sm">
                <SmartImage
                  src={item.media_url || item.thumbnail_url}
                  alt={item.title}
                  aspectClass="aspect-[4/3]"
                  fallbackLabel="[Foto Kegiatan · 4:3]"
                  zoomOnHover
                  class="rounded-none border-0 border-b border-border"
                />
                <CardContent class="p-4">
                  <p class="font-display text-sm font-bold text-foreground">{item.title}</p>
                  <p class="mt-1 text-xs text-muted-foreground">{item.category}</p>
                </CardContent>
              </Card>
            {/each}
          </div>
        {:else}
          <EmptyState
            variant="empty"
            title="Belum ada album foto dipublikasikan"
            description="Dokumentasi foto kegiatan sekolah dapat diunggah dari menu Galeri & Media Library."
          />
        {/if}
      </TabsContent>

      <TabsContent value="video">
        {#if videoItems.length > 0}
          <div class="grid gap-6 md:grid-cols-2">
            {#each videoItems.slice(0, 2) as video}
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
                <CardContent class="p-4">
                  <p class="font-display text-sm font-bold text-foreground">{video.title}</p>
                  {#if video.description}
                    <p class="mt-1 text-xs text-muted-foreground">{video.description}</p>
                  {/if}
                </CardContent>
              </Card>
            {/each}
          </div>
        {:else}
          <EmptyState
            variant="empty"
            title="Belum ada video kegiatan"
            description="Tautan video YouTube kegiatan sekolah akan tampil di tab ini."
          />
        {/if}
      </TabsContent>
    </Tabs>
  </div>
</section>

<section class="section-defer bg-brand-band py-16 text-white">
  <div use:reveal class="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:px-6 lg:flex-row lg:items-center lg:px-8">
    <div class="max-w-2xl space-y-2.5">
      <p class="text-xs font-semibold uppercase tracking-[0.08em] text-amber-300">
        {data.settings.ctaEyebrow}
      </p>
      <h2 class="font-display text-2xl font-extrabold leading-tight sm:text-3xl">
        {data.settings.ctaTitle}
      </h2>
      {#if data.settings.ctaSubtitle}
        <p class="text-sm leading-relaxed text-emerald-100/90 sm:text-base">
          {data.settings.ctaSubtitle}
        </p>
      {/if}
    </div>

    <div class="flex flex-wrap gap-3">
      <Button href="/register" variant="cta" size="lg">Daftar Akun SPMB</Button>
      <Button href="/unduhan" variant="glass-outline" size="lg">Unduh Brosur PDF</Button>
    </div>
  </div>
</section>

{#if data.home.testimonials.length > 0}
  <section class="section-defer bg-muted py-16 lg:py-20">
    <div use:reveal class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <SectionHeader
        eyebrow="Suara Orang Tua & Alumni"
        title="Testimoni Keluarga Besar Sekolah"
        class="mb-10"
      />
      <div class="grid gap-6 md:grid-cols-3">
        {#each data.home.testimonials as item}
          <Card class="flex flex-col justify-between p-6">
            <div class="space-y-3">
              <div class="flex items-center gap-1 text-amber-500" aria-label={`Rating ${item.rating} dari 5`}>
                <Award class="size-4" strokeWidth={1.75} aria-hidden="true" />
                <span class="text-xs font-bold tabular-nums">{item.rating}/5</span>
              </div>
              <p class="text-sm leading-relaxed text-foreground">"{item.content}"</p>
            </div>
            <div class="mt-5 border-t border-border pt-4">
              <p class="font-display text-sm font-bold text-foreground">{item.author_name}</p>
              <p class="text-xs text-muted-foreground">{item.author_role}</p>
            </div>
          </Card>
        {/each}
      </div>
    </div>
  </section>
{/if}
