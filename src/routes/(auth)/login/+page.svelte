<script lang="ts">
  import { enhance } from '$app/forms';
  import { Eye, EyeOff, LogIn } from '@lucide/svelte';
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

  let showPassword = $state(false);
  let submitting = $state(false);
</script>

<svelte:head>
  <title>Masuk Portal | {SCHOOL_IDENTITY.name}</title>
</svelte:head>

<Card class="rounded-2xl shadow-sm">
  <CardHeader class="space-y-2 p-6 pb-4 sm:px-8 sm:pt-8">
    <CardTitle as="h1" class="text-2xl text-foreground">Masuk ke portal sekolah</CardTitle>
    <CardDescription>
      Gunakan email dan kata sandi akun sekolah Anda.
    </CardDescription>
  </CardHeader>

  <CardContent class="space-y-6 px-6 pb-6 sm:px-8 sm:pb-8">
    {#if !data.supabaseConfigured}
      <Alert variant="warning" title="Mode fondasi lokal aktif">
        Kredensial Supabase belum diatur pada file <code>.env</code>. Validasi formulir tetap aktif
        untuk pengujian antarmuka.
      </Alert>
    {/if}

    {#if data.registered}
      <Alert variant="success" title="Pendaftaran akun berhasil">
        Periksa email Anda untuk tautan konfirmasi, lalu masuk menggunakan akun yang baru dibuat.
      </Alert>
    {/if}

    {#if data.next}
      <Alert variant="info" title="Autentikasi diperlukan">
        Masuk terlebih dahulu untuk mengakses halaman <code>{data.next}</code>.
      </Alert>
    {/if}

    {#if form?.formError}
      <Alert variant="destructive" title="Tidak dapat masuk">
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
      class="space-y-5"
    >
      {#if data.next}
        <input type="hidden" name="next" value={data.next} />
      {/if}

      <div class="space-y-1.5">
        <Label for="login-email">Alamat Email</Label>
        <Input
          id="login-email"
          name="email"
          type="email"
          autocomplete="email"
          placeholder="email@contoh.com"
          class="min-h-12 text-base"
          value={form?.email ?? ''}
          aria-invalid={Boolean(form?.fieldErrors?.email)}
          aria-describedby={form?.fieldErrors?.email ? 'login-email-error' : undefined}
          required
        />
        {#if form?.fieldErrors?.email?.[0]}
          <p id="login-email-error" class="text-xs font-medium text-destructive">
            {form.fieldErrors.email[0]}
          </p>
        {/if}
      </div>

      <div class="space-y-1.5">
        <div class="flex items-center justify-between gap-2">
          <Label for="login-password">Kata Sandi</Label>
          <a
            href="/forgot-password"
            class="text-xs font-semibold text-primary underline-offset-4 hover:underline"
          >
            Lupa kata sandi?
          </a>
        </div>

        <div class="relative">
          <Input
            id="login-password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autocomplete="current-password"
            placeholder="Masukkan kata sandi"
            class="min-h-12 pr-12 text-base"
            aria-invalid={Boolean(form?.fieldErrors?.password)}
            aria-describedby={form?.fieldErrors?.password ? 'login-password-error' : undefined}
            required
          />
          <button
            type="button"
            onclick={() => {
              showPassword = !showPassword;
            }}
            aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
            aria-pressed={showPassword}
            class="absolute right-1 top-1/2 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            {#if showPassword}
              <EyeOff class="size-4" strokeWidth={1.75} aria-hidden="true" />
            {:else}
              <Eye class="size-4" strokeWidth={1.75} aria-hidden="true" />
            {/if}
          </button>
        </div>

        {#if form?.fieldErrors?.password?.[0]}
          <p id="login-password-error" class="text-xs font-medium text-destructive">
            {form.fieldErrors.password[0]}
          </p>
        {/if}
      </div>

      <Button type="submit" class="min-h-12 w-full rounded-xl" disabled={submitting}>
        <LogIn class="size-4" strokeWidth={1.75} aria-hidden="true" />
        {submitting ? 'Memeriksa akun...' : 'Masuk Portal'}
      </Button>
    </form>

    <div class="border-t border-border pt-4 text-center text-sm text-muted-foreground">
      Belum memiliki akun pendaftar SPMB?
      <a href="/register" class="font-semibold text-primary underline-offset-4 hover:underline">
        Buat Akun Pendaftar
      </a>
    </div>
  </CardContent>
</Card>
