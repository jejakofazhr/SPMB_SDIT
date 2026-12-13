<script lang="ts">
  import type { AcademicYear } from '#lib/types/database.types';
  import { Button } from '#lib/components/ui/button';
  let { years, year }: { years: AcademicYear[]; year: AcademicYear | null } = $props();
</script>

<form method="GET" class="flex flex-wrap items-center gap-3 text-sm">
  <label for="report-year" class="font-semibold">Tahun ajaran</label>
  <select id="report-year" name="year" required value={year?.id ?? ''}
    class="min-h-11 rounded-lg border border-input bg-background px-3">
    {#if !year}<option value="" disabled>Pilih tahun</option>{/if}
    {#each years as option}
      <option value={option.id}>{option.name}{option.is_active ? ' (aktif)' : ''}</option>
    {/each}
  </select>
  <Button type="submit" variant="outline">Tampilkan</Button>
  {#if !year}
    <span>Pilih tahun ajaran untuk melihat data.</span>
  {:else if !year.is_active}
    <span>Tahun nonaktif · Hanya baca</span>
  {/if}
</form>
