<script lang="ts">
  import { pendingForm } from '#lib/actions/pending-form';
  import { EmptyState, MediaUploader, SectionHeader } from '#lib/components/shared';
  import { Alert } from '#lib/components/ui/alert';
  import { Button } from '#lib/components/ui/button';
  import { Card, CardContent, CardHeader, CardTitle } from '#lib/components/ui/card';
  import { Input } from '#lib/components/ui/input';
  import { Label } from '#lib/components/ui/label';
  import { Textarea } from '#lib/components/ui/textarea';
  import { ROLE_REGISTRY } from '#lib/config/status-registry';
  import type { ActionData, PageData } from './$types';

  interface Props {
    data: PageData;
    form: ActionData & { createValues?: { full_name: string; username: string; role: string } };
  }

  let { data, form }: Props = $props();
  let logoUrl = $state('');
  const staffRoles = ['admin', 'editor', 'verifier'] as const;
  const identityHref = '/admin/settings';
  const usersHref = '/admin/settings?tab=pengguna';
  const createValues = $derived(form?.createValues);
  const actionQuery = $derived(data.tab === 'pengguna'
    ? `&${new URLSearchParams({ tab: 'pengguna', q: data.q, page: String(data.page) })}` : '');

  $effect(() => {
    if (data.tab === 'identitas') logoUrl = data.settings.logoUrl ?? '';
  });

  function usersPage(q: string, page: number) {
    return `${usersHref}&${new URLSearchParams({ q, page: String(page) })}`;
  }
</script>

<svelte:head>
  <title>{data.tab === 'pengguna' ? 'Pengguna' : 'Pengaturan'} | Admin</title>
</svelte:head>

<div class="mx-auto max-w-6xl space-y-6">
  <SectionHeader headingLevel="h1" title="Pengaturan" />

  <nav aria-label="Pengaturan" class="flex flex-wrap gap-2 border-b border-border pb-3">
    <Button href={identityHref} variant={data.tab === 'identitas' ? 'secondary' : 'ghost'} aria-current={data.tab === 'identitas' ? 'page' : undefined}>Identitas & Kontak</Button>
    <Button href={usersHref} variant={data.tab === 'pengguna' ? 'secondary' : 'ghost'} aria-current={data.tab === 'pengguna' ? 'page' : undefined}>Pengguna</Button>
  </nav>

  {#if form?.success}
    <Alert variant="success" title="Perubahan disimpan">{form.success}</Alert>
  {/if}
  {#if form?.error}
    <Alert variant="destructive" title="Gagal menyimpan">{form.error}</Alert>
  {/if}

  {#if data.tab === 'identitas'}
      <Card>
        <CardHeader>
          <CardTitle>Identitas Sekolah, Kontak & CTA SPMB</CardTitle>
        </CardHeader>
        <CardContent>
          <form method="POST" action="?/saveSettings" use:pendingForm class="space-y-4">
            <div class="grid gap-4 sm:grid-cols-2">
              <div class="space-y-1.5">
                <Label for="set-name">Nama Sekolah</Label>
                <Input id="set-name" name="school_name" value={data.settings.schoolName} required />
              </div>
              <div class="space-y-1.5">
                <Label for="set-tagline">Tagline Sekolah</Label>
                <Input id="set-tagline" name="tagline" value={data.settings.tagline} />
              </div>
            </div>

            <div class="space-y-2">
              <Label for="set-logo">URL Logo Sekolah</Label>
              <Input id="set-logo" name="logo_url" bind:value={logoUrl} />
              <MediaUploader
                folder="brand"
                label="Unggah Logo Sekolah (PNG / SVG / WebP)"
                currentUrl={logoUrl}
                onUploaded={(info) => {
                  logoUrl = info.publicUrl;
                }}
              />
            </div>

            <div class="space-y-1.5">
              <Label for="set-addr">Alamat Lengkap Sekolah</Label>
              <Textarea id="set-addr" name="address" value={data.settings.address} rows={2} />
            </div>

            <div class="grid gap-4 sm:grid-cols-3">
              <div class="space-y-1.5">
                <Label for="set-email">Email Resmi</Label>
                <Input id="set-email" name="email" type="email" value={data.settings.email} />
              </div>
              <div class="space-y-1.5">
                <Label for="set-phone">Nomor Telepon</Label>
                <Input id="set-phone" name="phone" value={data.settings.phone} />
              </div>
              <div class="space-y-1.5">
                <Label for="set-wa">Nomor WhatsApp Layanan Sekolah</Label>
                <Input
                  id="set-wa"
                  name="whatsapp_number"
                  value={data.settings.whatsappNumber}
                  placeholder="08xxxxxxxxxx"
                />
              </div>
            </div>

            <div class="grid gap-4 border-t border-border pt-4 sm:grid-cols-2">
              <div class="space-y-1.5">
                <Label for="set-cta-eye">Label Banner SPMB</Label>
                <Input id="set-cta-eye" name="cta_eyebrow" value={data.settings.ctaEyebrow} />
              </div>
              <div class="space-y-1.5">
                <Label for="set-cta-title">Judul Banner CTA SPMB</Label>
                <Input id="set-cta-title" name="cta_title" value={data.settings.ctaTitle} />
              </div>
            </div>

            <div class="space-y-1.5">
              <Label for="set-cta-sub">Subjudul Banner CTA SPMB</Label>
              <Textarea id="set-cta-sub" name="cta_subtitle" value={data.settings.ctaSubtitle} rows={2} />
            </div>

            <div class="grid gap-4 border-t border-border pt-4 sm:grid-cols-2 lg:grid-cols-4">
              <div class="space-y-1.5">
                <Label for="set-ig">Instagram URL</Label>
                <Input id="set-ig" name="instagram" value={data.settings.socialLinks.instagram} />
              </div>
              <div class="space-y-1.5">
                <Label for="set-fb">Facebook URL</Label>
                <Input id="set-fb" name="facebook" value={data.settings.socialLinks.facebook} />
              </div>
              <div class="space-y-1.5">
                <Label for="set-yt">YouTube URL</Label>
                <Input id="set-yt" name="youtube" value={data.settings.socialLinks.youtube} />
              </div>
              <div class="space-y-1.5">
                <Label for="set-tt">TikTok URL</Label>
                <Input id="set-tt" name="tiktok" value={data.settings.socialLinks.tiktok} />
              </div>
            </div>

            <Button type="submit" pendingLabel="Menyimpan…">Simpan Pengaturan Situs</Button>
          </form>
        </CardContent>
      </Card>
  {:else}
      <Card>
        <CardHeader><CardTitle>Buat Akun Internal</CardTitle></CardHeader>
        <CardContent>
          <form method="POST" action={`?/createInternal${actionQuery}`} use:pendingForm class="space-y-4">
            <div class="grid gap-4 sm:grid-cols-2">
              <div class="space-y-1.5">
                <Label for="internal-name">Nama Lengkap</Label>
                <Input id="internal-name" name="full_name" value={createValues?.full_name ?? ''} minlength={3} maxlength={120} required />
              </div>
              <div class="space-y-1.5">
                <Label for="internal-username">Username</Label>
                <Input id="internal-username" name="username" value={createValues?.username ?? ''} autocapitalize="none" spellcheck={false} minlength={3} maxlength={32} aria-describedby="internal-username-help" required />
                <p id="internal-username-help" class="text-xs text-muted-foreground">3–32 karakter. Gunakan huruf, angka, titik, garis bawah, atau tanda hubung.</p>
              </div>
              <div class="space-y-1.5">
                <Label for="internal-password">Kata Sandi Awal</Label>
                <Input id="internal-password" name="password" type="password" autocomplete="new-password" minlength={8} aria-describedby="internal-password-help" required />
                <p id="internal-password-help" class="text-xs text-muted-foreground">Minimal 8 karakter, termasuk huruf dan angka.</p>
              </div>
              <div class="space-y-1.5">
                <Label for="internal-role">Peran</Label>
                <select id="internal-role" name="role" value={createValues?.role ?? ''} class="min-h-11 w-full rounded-lg border border-input bg-background px-3 text-sm" required>
                  <option value="" disabled>Pilih peran</option>
                  {#each staffRoles as role}
                    <option value={role}>{ROLE_REGISTRY[role].label}</option>
                  {/each}
                </select>
              </div>
            </div>
            <Button type="submit" pendingLabel="Membuat akun…">Buat Akun Internal</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Daftar Pengguna</CardTitle>
        </CardHeader>
        <CardContent class="space-y-3">
          <form method="GET" action={identityHref} class="flex flex-wrap items-end gap-2" role="search">
            <input type="hidden" name="tab" value="pengguna" />
            <div class="min-w-0 flex-1 space-y-1.5">
              <Label for="user-search">Cari pengguna</Label>
              <Input id="user-search" name="q" type="search" value={data.q} maxlength={120} placeholder="Nama, username, atau email" />
            </div>
            <Button type="submit" variant="outline">Cari</Button>
            {#if data.q}<Button href={usersHref} variant="ghost">Hapus pencarian</Button>{/if}
          </form>
          {#if data.users.length}
            {#each data.users as account (account.id)}
              {@const meta = ROLE_REGISTRY[account.role]}
              {@const handle = account.username ?? account.email}
              <div class="space-y-3 rounded-xl border border-border p-4">
                <div class="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div class="min-w-0 space-y-1">
                  <div class="flex flex-wrap items-center gap-2">
                    <p class="font-display text-sm font-bold text-foreground">
                      {account.full_name || handle}
                    </p>
                    <span
                      class={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                    >
                      {meta.label}
                    </span>
                  </div>
                  <p class="break-all text-xs text-muted-foreground">{handle}</p>
                </div>

                <form method="POST" action={`?/updateRole${actionQuery}`} use:pendingForm class="flex flex-wrap items-center gap-2">
                  <input type="hidden" name="profile_id" value={account.id} />
                  <label for={`role-${account.id}`} class="sr-only">
                    Pilih peran untuk {handle}
                  </label>
                  <select
                    id={`role-${account.id}`}
                    name="role"
                    value={account.role}
                    class="min-h-10 rounded-lg border border-input bg-background px-3 text-xs font-semibold"
                  >
                    {#if !account.username}<option value="student">{ROLE_REGISTRY.student.label}</option>{/if}
                    {#each staffRoles as role}<option value={role}>{ROLE_REGISTRY[role].label}</option>{/each}
                  </select>
                  <Button type="submit" variant="outline" size="sm" pendingLabel="Menyimpan…">Simpan Peran</Button>
                </form>
                </div>
                {#if account.username}
                  <details class="border-t border-border pt-3">
                    <summary class="cursor-pointer text-sm font-semibold text-primary">Atur Ulang Kata Sandi</summary>
                    <form method="POST" action={`?/resetPassword${actionQuery}`} use:pendingForm class="mt-3 flex flex-wrap items-end gap-2">
                      <input type="hidden" name="profile_id" value={account.id} />
                      <div class="space-y-1.5">
                        <Label for={`password-${account.id}`}>Kata Sandi Baru untuk {handle}</Label>
                        <Input id={`password-${account.id}`} name="password" type="password" autocomplete="new-password" minlength={8} placeholder="Minimal 8 karakter, huruf dan angka" required />
                      </div>
                      <Button type="submit" variant="outline" size="sm" pendingLabel="Menyimpan…">Simpan Kata Sandi</Button>
                    </form>
                  </details>
                {/if}
              </div>
            {/each}
          {:else}
            <EmptyState
              variant="empty"
              title={data.q ? 'Pengguna tidak ditemukan' : 'Tidak ada pengguna di halaman ini'}
            />
          {/if}
          {#if data.totalPages > 1 || data.page > 1}
            <nav aria-label="Halaman pengguna" class="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
              <p class="text-sm text-muted-foreground">Halaman {data.page} dari {data.totalPages} · {data.total} pengguna</p>
              <div class="flex gap-2">
                {#if data.page > 1}<Button href={usersPage(data.q, Math.min(data.page - 1, data.totalPages))} size="sm" variant="outline">Sebelumnya</Button>{/if}
                {#if data.page < data.totalPages}<Button href={usersPage(data.q, data.page + 1)} size="sm" variant="outline">Berikutnya</Button>{/if}
              </div>
            </nav>
          {/if}
        </CardContent>
      </Card>
  {/if}
</div>
