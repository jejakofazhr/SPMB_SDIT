<script lang="ts">
  import { enhance } from '$app/forms';
  import { Mail } from '@lucide/svelte';
  import { Alert } from '#lib/components/ui/alert';
  import { Button } from '#lib/components/ui/button';
  import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card';
  import { Input } from '#lib/components/ui/input';
  import { Label } from '#lib/components/ui/label';
  import { SCHOOL_IDENTITY } from '#lib/config/navigation';
  import type { ActionData, PageData } from './$types';

  interface Props {
    data: PageData;
    form: ActionData;
  }

  let { data, form }: Props = $props();
  let submitting = $state(false);
</script>

<svelte:head>
  <title>Atur Ulang Kata Sandi | {SCHOOL_IDENTITY.name}</title>
</svelte:head>

<Card class="shadow-sm">
  <CardHeader class="space-y-1.5">
    <p class="text-xs font-semibold uppercase tracking-[0.08em] text-primary">
      Pemulihan Akses
    </p>
    <CardTitle as="h1" class="text-2xl text-foreground">Lupa Kata Sandi</CardTitle>
    <CardDescription>
      Masukkan email akun terdaftar untuk menerima tautan pemulihan kata sandi.
    </CardDescription>
  </CardHeader>

  <CardContent class="space-y-5">
    {#if !data.supabaseConfigured}
      <Alert variant="warning" title="Mode fondasi lokal aktif">
        Kredensial Supabase belum diatur pada file <code>.env</code>. Validasi email tetap aktif.
      </Alert>
    {/if}

    {#if form?.sent}
      <Alert variant="success" title="Tautan pemulihan dikirim">
        Jika alamat <strong>{form.email}</strong> terdaftar, tautan pemulihan telah dikirim ke kotak
        masuk Anda.
      </Alert>
    {/if}

    {#if form?.formError}
      <Alert variant="destructive" title="Gagal mengirim tautan">
        {form.formError}
      </Alert>
    {/if}

    <form
      method="POST"
      novalidate
      use:enhance={() => {
        submitting = true;
        return async ({ update }) => {
          submitting = false;
          await update();
        };
      }}
      class="space-y-4"
    >
      <div class="space-y-1.5">
        <Label for="forgot-email">Alamat Email Terdaftar</Label>
        <Input
          id="forgot-email"
          name="email"
          type="email"
          autocomplete="email"
          placeholder="email@contoh.com"
          value={form?.email ?? ''}
          aria-invalid={Boolean(form?.fieldErrors?.email)}
          aria-describedby={form?.fieldErrors?.email ? 'forgot-email-error' : undefined}
          required
        />
        {#if form?.fieldErrors?.email?.[0]}
          <p id="forgot-email-error" class="text-xs font-medium text-destructive">
            {form.fieldErrors.email[0]}
          </p>
        {/if}
      </div>

      <Button type="submit" class="w-full" disabled={submitting}>
        <Mail class="size-4" strokeWidth={1.75} aria-hidden="true" />
        {submitting ? 'Mengirim tautan...' : 'Kirim Tautan Pemulihan'}
      </Button>
    </form>

    <div class="border-t border-border pt-4 text-center text-sm text-muted-foreground">
      Ingat kata sandi Anda?
      <a href="/login" class="font-semibold text-primary underline-offset-4 hover:underline">
        Kembali ke halaman masuk
      </a>
    </div>
  </CardContent>
</Card>
