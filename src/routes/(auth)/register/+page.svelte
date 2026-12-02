<script lang="ts">
  import { enhance } from '$app/forms';
  import { Eye, EyeOff, UserPlus } from '@lucide/svelte';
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
  let showConfirmPassword = $state(false);
  let submitting = $state(false);
</script>

<svelte:head>
  <title>Daftar Akun SPMB | {SCHOOL_IDENTITY.name}</title>
</svelte:head>

<Card class="shadow-sm">
  <CardHeader class="space-y-1.5">
    <p class="text-xs font-semibold uppercase tracking-[0.08em] text-primary">
      Registrasi Orang Tua / Calon Siswa
    </p>
    <CardTitle as="h1" class="text-2xl text-foreground">Buat Akun SPMB</CardTitle>
    <CardDescription>
      Akun baru otomatis mendapat peran <code>student</code> untuk mengisi formulir pendaftaran daring.
    </CardDescription>
  </CardHeader>

  <CardContent class="space-y-5">
    {#if !data.supabaseConfigured}
      <Alert variant="warning" title="Mode fondasi lokal aktif">
        Kredensial Supabase belum diatur pada file <code>.env</code>. Validasi Zod tetap berjalan saat
        formulir dikirim.
      </Alert>
    {/if}

    {#if form?.formError}
      <Alert variant="destructive" title="Pendaftaran belum dapat disimpan">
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
        <Label for="reg-name">Nama Lengkap Orang Tua / Calon Siswa</Label>
        <Input
          id="reg-name"
          name="full_name"
          type="text"
          autocomplete="name"
          placeholder="Masukkan nama lengkap"
          value={form?.values?.full_name ?? ''}
          aria-invalid={Boolean(form?.fieldErrors?.full_name)}
          aria-describedby={form?.fieldErrors?.full_name ? 'reg-name-error' : undefined}
          required
        />
        {#if form?.fieldErrors?.full_name?.[0]}
          <p id="reg-name-error" class="text-xs font-medium text-destructive">
            {form.fieldErrors.full_name[0]}
          </p>
        {/if}
      </div>

      <div class="space-y-1.5">
        <Label for="reg-phone">Nomor WhatsApp Aktif</Label>
        <Input
          id="reg-phone"
          name="phone"
          type="tel"
          autocomplete="tel"
          placeholder="08xxxxxxxxxx"
          value={form?.values?.phone ?? ''}
          aria-invalid={Boolean(form?.fieldErrors?.phone)}
          aria-describedby={form?.fieldErrors?.phone ? 'reg-phone-error' : undefined}
          required
        />
        {#if form?.fieldErrors?.phone?.[0]}
          <p id="reg-phone-error" class="text-xs font-medium text-destructive">
            {form.fieldErrors.phone[0]}
          </p>
        {/if}
      </div>

      <div class="space-y-1.5">
        <Label for="reg-email">Alamat Email</Label>
        <Input
          id="reg-email"
          name="email"
          type="email"
          autocomplete="email"
          placeholder="email@contoh.com"
          value={form?.values?.email ?? ''}
          aria-invalid={Boolean(form?.fieldErrors?.email)}
          aria-describedby={form?.fieldErrors?.email ? 'reg-email-error' : undefined}
          required
        />
        {#if form?.fieldErrors?.email?.[0]}
          <p id="reg-email-error" class="text-xs font-medium text-destructive">
            {form.fieldErrors.email[0]}
          </p>
        {/if}
      </div>

      <div class="space-y-1.5">
        <Label for="reg-password">Kata Sandi</Label>
        <div class="relative">
          <Input
            id="reg-password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autocomplete="new-password"
            placeholder="Minimal 8 karakter (huruf dan angka)"
            class="pr-12"
            aria-invalid={Boolean(form?.fieldErrors?.password)}
            aria-describedby={form?.fieldErrors?.password ? 'reg-password-error' : undefined}
            required
          />
          <button
            type="button"
            onclick={() => {
              showPassword = !showPassword;
            }}
            aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
            aria-pressed={showPassword}
            class="absolute right-1 top-1/2 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            {#if showPassword}
              <EyeOff class="size-4" strokeWidth={1.75} aria-hidden="true" />
            {:else}
              <Eye class="size-4" strokeWidth={1.75} aria-hidden="true" />
            {/if}
          </button>
        </div>
        {#if form?.fieldErrors?.password?.[0]}
          <p id="reg-password-error" class="text-xs font-medium text-destructive">
            {form.fieldErrors.password[0]}
          </p>
        {/if}
      </div>

      <div class="space-y-1.5">
        <Label for="reg-confirm">Konfirmasi Kata Sandi</Label>
        <div class="relative">
          <Input
            id="reg-confirm"
            name="confirm_password"
            type={showConfirmPassword ? 'text' : 'password'}
            autocomplete="new-password"
            placeholder="Ulangi kata sandi"
            class="pr-12"
            aria-invalid={Boolean(form?.fieldErrors?.confirm_password)}
            aria-describedby={form?.fieldErrors?.confirm_password ? 'reg-confirm-error' : undefined}
            required
          />
          <button
            type="button"
            onclick={() => {
              showConfirmPassword = !showConfirmPassword;
            }}
            aria-label={
              showConfirmPassword ? 'Sembunyikan konfirmasi kata sandi' : 'Tampilkan konfirmasi kata sandi'
            }
            aria-pressed={showConfirmPassword}
            class="absolute right-1 top-1/2 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            {#if showConfirmPassword}
              <EyeOff class="size-4" strokeWidth={1.75} aria-hidden="true" />
            {:else}
              <Eye class="size-4" strokeWidth={1.75} aria-hidden="true" />
            {/if}
          </button>
        </div>
        {#if form?.fieldErrors?.confirm_password?.[0]}
          <p id="reg-confirm-error" class="text-xs font-medium text-destructive">
            {form.fieldErrors.confirm_password[0]}
          </p>
        {/if}
      </div>

      <Button type="submit" variant="cta" class="w-full" disabled={submitting}>
        <UserPlus class="size-4" strokeWidth={1.75} aria-hidden="true" />
        {submitting ? 'Mendaftarkan akun...' : 'Daftar Akun SPMB'}
      </Button>
    </form>

    <div class="border-t border-border pt-4 text-center text-sm text-muted-foreground">
      Sudah memiliki akun?
      <a href="/login" class="font-semibold text-primary underline-offset-4 hover:underline">
        Masuk di sini
      </a>
    </div>
  </CardContent>
</Card>
