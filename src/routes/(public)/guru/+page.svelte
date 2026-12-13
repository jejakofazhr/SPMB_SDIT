<script lang="ts">
  import { Search } from '@lucide/svelte';
  import { EmptyState, SectionHeader, SmartImage } from '#lib/components/shared';
  import { Badge } from '#lib/components/ui/badge';
  import { Card, CardContent } from '#lib/components/ui/card';
  import { Input } from '#lib/components/ui/input';
  import type { StaffDepartment } from '#lib/types/database.types';
  import type { PageData } from './$types';

  interface Props {
    data: PageData;
  }

  let { data }: Props = $props();

  let searchQuery = $state('');
  let selectedDepartment = $state<'all' | StaffDepartment>('all');

  const departmentMeta: Record<StaffDepartment, { label: string; badgeVariant: 'secondary' | 'accent' | 'outline' }> = {
    pimpinan: { label: 'Pimpinan', badgeVariant: 'secondary' },
    guru_kelas: { label: 'Guru Kelas', badgeVariant: 'outline' },
    tahfidz: { label: 'Guru Tahfidz', badgeVariant: 'accent' },
    staf: { label: 'Staf & TU', badgeVariant: 'outline' }
  };

  const filterOptions: Array<{ value: 'all' | StaffDepartment; label: string }> = [
    { value: 'all', label: 'Semua Unit' },
    { value: 'pimpinan', label: 'Pimpinan' },
    { value: 'guru_kelas', label: 'Guru Kelas' },
    { value: 'tahfidz', label: 'Guru Tahfidz' },
    { value: 'staf', label: 'Staf & TU' }
  ];

  const filteredStaff = $derived(
    data.staff.filter((member) => {
      const matchesDept = selectedDepartment === 'all' || member.department === selectedDepartment;
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        member.full_name.toLowerCase().includes(q) ||
        member.role_title.toLowerCase().includes(q);
      return matchesDept && matchesQuery;
    })
  );

  const featuredLeader = $derived(
    selectedDepartment === 'all' && !searchQuery.trim()
      ? filteredStaff.find((member) => member.department === 'pimpinan') ?? null
      : null
  );

  const gridStaff = $derived(
    featuredLeader
      ? filteredStaff.filter((member) => member.id !== featuredLeader.id)
      : filteredStaff
  );
</script>

<svelte:head>
  <title>Guru & Staf | {data.settings.schoolName}</title>
  <meta
    name="description"
    content={`Direktori pendidik, wali kelas, pembina tahfidz, dan staf ${data.settings.schoolName}.`}
  />
</svelte:head>

<section class="border-b border-border bg-muted/60 py-10 lg:py-14">
  <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
    <nav aria-label="Breadcrumb" class="mb-3 text-xs font-medium text-muted-foreground">
      <a href="/" class="hover:text-primary hover:underline">Beranda</a>
      <span class="mx-1.5">/</span>
      <span class="text-foreground">Guru & Staf</span>
    </nav>

    <SectionHeader
      headingLevel="h1"
      title="Pendidik & Tenaga Kependidikan"
      subtitle={`Jajaran pimpinan, wali kelas, pembina tahfidz Al-Quran, dan staf pendamping ${data.settings.schoolName}.`}
    />
  </div>
</section>

<section class="bg-background py-12 lg:py-16">
  <div class="mx-auto max-w-7xl space-y-8 px-4 sm:px-6 lg:px-8">
    <div class="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
      <div class="relative w-full lg:max-w-sm">
        <Search
          class="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          strokeWidth={1.75}
          aria-hidden="true"
        />
        <label for="staff-search" class="sr-only">Cari nama guru atau jabatan</label>
        <Input
          id="staff-search"
          type="search"
          bind:value={searchQuery}
          placeholder="Cari nama guru, wali kelas, atau bidang..."
          class="pl-10"
        />
      </div>

      <div class="flex flex-wrap gap-2" role="group" aria-label="Filter unit guru dan staf">
        {#each filterOptions as option}
          <button
            type="button"
            aria-pressed={selectedDepartment === option.value}
            onclick={() => {
              selectedDepartment = option.value;
            }}
            class={`min-h-10 rounded-full border px-4 text-xs font-semibold transition-colors ${
              selectedDepartment === option.value
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-card text-foreground hover:bg-muted'
            }`}
          >
            {option.label}
          </button>
        {/each}
      </div>
    </div>

    {#if featuredLeader}
      <Card class="overflow-hidden border-emerald-200 bg-secondary/35 shadow-xs">
        <div class="grid items-center gap-6 p-6 sm:grid-cols-[180px_1fr] sm:p-8">
          <SmartImage
            src={featuredLeader.photo_url}
            alt={featuredLeader.full_name}
            width={240}
            height={300}
            aspectClass="aspect-[4/5]"
            fallbackLabel="[Foto 4:5]"
          />
          <div class="space-y-2">
            <Badge variant="secondary">Pimpinan Sekolah</Badge>
            <h2 class="font-display text-2xl font-bold text-foreground">
              {featuredLeader.full_name}
            </h2>
            <p class="text-sm font-medium text-muted-foreground">{featuredLeader.role_title}</p>
          </div>
        </div>
      </Card>
    {/if}

    {#if gridStaff.length > 0}
      <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {#each gridStaff as member}
          {@const dept = departmentMeta[member.department]}
          <Card class="overflow-hidden">
            <SmartImage
              src={member.photo_url}
              alt={member.full_name}
              width={320}
              height={400}
              aspectClass="aspect-[4/5]"
              fallbackLabel="[Foto 4:5]"
              class="rounded-none border-0 border-b border-border"
            />
            <CardContent class="space-y-1.5 p-4">
              <Badge variant={dept.badgeVariant}>{dept.label}</Badge>
              <h3 class="font-display text-base font-bold text-foreground">{member.full_name}</h3>
              <p class="text-xs text-muted-foreground">{member.role_title}</p>
            </CardContent>
          </Card>
        {/each}
      </div>
    {:else if !featuredLeader}
      <EmptyState
        variant="empty"
        title="Data guru & staf belum tersedia"
        description={searchQuery || selectedDepartment !== 'all'
          ? 'Tidak ada data pendidik yang cocok dengan filter atau kata kunci pencarian.'
          : 'Data guru, pembina tahfidz, dan staf dapat ditambahkan melalui menu Guru & Staf di Panel Admin.'}
        actionLabel={searchQuery || selectedDepartment !== 'all' ? 'Reset Filter' : undefined}
        onAction={searchQuery || selectedDepartment !== 'all'
          ? () => {
              searchQuery = '';
              selectedDepartment = 'all';
            }
          : undefined}
      />
    {/if}
  </div>
</section>
