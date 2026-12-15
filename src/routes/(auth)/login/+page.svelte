<script lang="ts">
  import { pendingForm } from '#lib/actions/pending-form';
  import { Eye, EyeOff, LogIn } from '@lucide/svelte';
  import { Alert } from '#lib/components/ui/alert';
  import { Button } from '#lib/components/ui/button';
  import { Card, CardContent, CardHeader, CardTitle } from '#lib/components/ui/card';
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
</script>

<svelte:head>
  <title>Masuk Portal | {SCHOOL_IDENTITY.name}</title>
</svelte:head>

<Card class="rounded-2xl shadow-sm">
  <CardHeader class="space-y-2 p-6 pb-4 sm:px-8 sm:pt-8">
    <CardTitle as="h1" class="text-2xl text-foreground">Masuk ke portal sekolah</CardTitle>
  </CardHeader>

  <CardContent class="space-y-6 px-6 pb-6 sm:px-8 sm:pb-8">
    {#if !data.supabaseConfigured}
      <Alert variant="warning" title="Layanan masuk sedang tidak tersedia">Silakan coba lagi nanti.</Alert>
    {/if}

    {#if data.registered}
      <Alert variant="info" title="Periksa email Anda">
        <p>Periksa kotak masuk dan folder spam untuk tautan konfirmasi. Jika sudah memiliki akun, silakan masuk.</p>
        <p class="mt-2">Jika email belum tiba, tunggu beberapa menit sebelum mencoba lagi. Layanan dapat membatasi pengiriman.</p>
      </Alert>
    {/if}

    {#if data.next}
      <Alert variant="info" title="Masuk untuk melanjutkan" />
    {/if}

    {#if form?.formError}
      <Alert variant="destructive" title="Tidak dapat masuk">
        {form.formError}
      </Alert>
    {/if}

    <form
      method="POST"
      novalidate
      use:pendingForm
      class="space-y-5"
    >
      {#if data.next}
        <input type="hidden" name="next" value={data.next} />
      {/if}

      <div class="space-y-1.5">
        <Label for="login-identifier">Email atau username</Label>
        <Input
          id="login-identifier"
          name="identifier"
          type="text"
          autocomplete="username"
          autocapitalize="none"
          spellcheck={false}
          class="min-h-12 text-base"
          value={form?.identifier ?? ''}
          aria-invalid={Boolean(form?.fieldErrors?.identifier)}
          aria-describedby={form?.fieldErrors?.identifier ? 'login-identifier-error' : undefined}
          required
        />
        {#if form?.fieldErrors?.identifier?.[0]}
          <p id="login-identifier-error" class="text-xs font-medium text-destructive">
            {form.fieldErrors.identifier[0]}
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

      <Button type="submit" class="min-h-12 w-full rounded-xl" pendingLabel="Memeriksa akun…">
        <LogIn class="size-4" strokeWidth={1.75} aria-hidden="true" />
        Masuk Portal
      </Button>
    </form>

    <div class="border-t border-border pt-4 text-center text-sm text-muted-foreground">
      Belum memiliki akun pendaftar SPMB?
      <a href="/register" class="font-semibold text-primary underline-offset-4 hover:underline">
        Daftar Akun SPMB
      </a>
    </div>
  </CardContent>
</Card>
