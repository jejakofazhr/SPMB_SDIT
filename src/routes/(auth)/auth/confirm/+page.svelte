<script lang="ts">
  import { pendingForm } from '#lib/actions/pending-form';
  import { Alert } from '#lib/components/ui/alert';
  import { Button } from '#lib/components/ui/button';
  import { Card, CardContent, CardHeader, CardTitle } from '#lib/components/ui/card';
  import type { PageProps } from './$types';

  let { data, form }: PageProps = $props();
</script>

<svelte:head><title>Konfirmasi Email SPMB</title></svelte:head>

<Card class="shadow-sm">
  <CardHeader><CardTitle as="h1">Konfirmasi Email SPMB</CardTitle></CardHeader>
  <CardContent class="space-y-4">
    {#if form?.error || !data.hasToken}
      <Alert variant="warning" title={form?.error ?? 'Tautan konfirmasi tidak tersedia.'}>
        Jika email sudah dikonfirmasi, silakan masuk dengan akun Anda.
      </Alert>
    {/if}
    {#if data.hasToken}
      <form method="POST" use:pendingForm>
        <Button type="submit" pendingLabel="Mengonfirmasi…">Konfirmasi Email dan Buka Portal</Button>
      </form>
    {/if}
    <a href="/login" class="text-sm font-semibold text-primary hover:underline">Kembali ke halaman masuk</a>
  </CardContent>
</Card>
