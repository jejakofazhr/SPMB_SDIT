<script lang="ts">
  import { Clock, User } from '@lucide/svelte';
  import { EmptyState, SectionHeader, SmartImage } from '#lib/components/shared';
  import { Card, CardContent } from '#lib/components/ui/card';
  import type { PageData } from './$types';

  interface Props {
    data: PageData;
  }

  let { data }: Props = $props();
</script>

<svelte:head>
  <title>Ekstrakurikuler | {data.settings.schoolName}</title>
  <meta
    name="description"
    content={`Daftar kegiatan ekstrakurikuler, jadwal latihan, dan pembina di ${data.settings.schoolName}.`}
  />
</svelte:head>

<section class="border-b border-border bg-muted/60 py-10 lg:py-14">
  <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
    <nav aria-label="Breadcrumb" class="mb-3 text-xs font-medium text-muted-foreground">
      <a href="/" class="hover:text-primary hover:underline">Beranda</a>
      <span class="mx-1.5">/</span>
      <span class="text-foreground">Ekstrakurikuler</span>
    </nav>

    <SectionHeader
      headingLevel="h1"
      title="Ekstrakurikuler & Pengembangan Bakat"
      subtitle="Kegiatan pembinaan minat, olahraga, seni, pramuka, dan keterampilan peserta didik."
    />
  </div>
</section>

<section class="bg-background py-12 lg:py-16">
  <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
    {#if data.extracurriculars.length > 0}
      <div class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {#each data.extracurriculars as ekskul}
          <Card class="overflow-hidden">
            <SmartImage
              src={ekskul.image_url}
              alt={ekskul.name}
              aspectClass="aspect-[4/3]"
              fallbackLabel={`[Foto ${ekskul.name} · 4:3]`}
              class="rounded-none border-0 border-b border-border"
            />
            <CardContent class="space-y-2.5 p-5">
              <h2 class="font-display text-lg font-bold text-foreground">{ekskul.name}</h2>
              {#if ekskul.description}
                <p class="text-sm leading-relaxed text-muted-foreground">{ekskul.description}</p>
              {/if}
              <div class="space-y-1 border-t border-border pt-3 text-xs text-muted-foreground">
                {#if ekskul.schedule}
                  <p class="flex items-center gap-1.5">
                    <Clock class="size-3.5 text-primary" strokeWidth={1.75} aria-hidden="true" />
                    <span>{ekskul.schedule}</span>
                  </p>
                {/if}
                {#if ekskul.coach_name}
                  <p class="flex items-center gap-1.5">
                    <User class="size-3.5 text-primary" strokeWidth={1.75} aria-hidden="true" />
                    <span>Pembina: {ekskul.coach_name}</span>
                  </p>
                {/if}
              </div>
            </CardContent>
          </Card>
        {/each}
      </div>
    {:else}
      <EmptyState
        variant="empty"
        title="Daftar ekstrakurikuler belum ditambahkan"
        description="Admin atau Editor dapat menambahkan ekstrakurikuler beserta jadwal dan pembinanya di Panel Admin."
      />
    {/if}
  </div>
</section>
