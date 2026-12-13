<script lang="ts">
  import { enhance } from '$app/forms';
  import { EmptyState, MediaUploader, SectionHeader } from '#lib/components/shared';
  import { Alert } from '#lib/components/ui/alert';
  import { Button } from '#lib/components/ui/button';
  import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card';
  import { Input } from '#lib/components/ui/input';
  import { Label } from '#lib/components/ui/label';
  import { Tabs, TabsContent, TabsList, TabsTrigger } from '#lib/components/ui/tabs';
  import { Textarea } from '#lib/components/ui/textarea';
  import { ROLE_REGISTRY } from '#lib/config/status-registry';
  import type { ActionData, PageData } from './$types';

  interface Props {
    data: PageData;
    form: ActionData;
  }

  let { data, form }: Props = $props();
  let activeTab = $state('identitas');
  let logoUrl = $state('');

  $effect(() => {
    logoUrl = data.settings.logoUrl ?? '';
  });
</script>

<svelte:head>
  <title>Pengaturan & Manajemen User | Admin</title>
</svelte:head>

<div class="mx-auto max-w-6xl space-y-6">
  <SectionHeader
    eyebrow="Sistem (Khusus Admin)"
    headingLevel="h1"
    title="Pengaturan Situs & Manajemen User"
    subtitle="Kelola identitas sekolah, logo, kontak WhatsApp CS, serta penetapan 4 peran pengguna resmi."
  />

  {#if form?.success}
    <Alert variant="success" title="Perubahan disimpan">{form.success}</Alert>
  {/if}
  {#if form?.error}
    <Alert variant="destructive" title="Gagal menyimpan">{form.error}</Alert>
  {/if}

  <Tabs bind:value={activeTab}>
    <TabsList>
      <TabsTrigger value="identitas">Identitas & Kontak</TabsTrigger>
      <TabsTrigger value="users">Manajemen User ({data.users.length})</TabsTrigger>
    </TabsList>

    <TabsContent value="identitas" class="mt-6">
      <Card>
        <CardHeader>
          <CardTitle>Identitas Sekolah, Kontak & CTA SPMB</CardTitle>
          <CardDescription>
            Perubahan langsung diterapkan pada Navbar, Footer, dan tombol WhatsApp melayang.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form method="POST" action="?/saveSettings" use:enhance class="space-y-4">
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
                <Label for="set-wa">Nomor WhatsApp CS (Aktifkan FAB WA)</Label>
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
                <Label for="set-cta-eye">Eyebrow Banner CTA SPMB</Label>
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

            <Button type="submit">Simpan Pengaturan Situs</Button>
          </form>
        </CardContent>
      </Card>
    </TabsContent>

    <TabsContent value="users" class="mt-6">
      <Card>
        <CardHeader>
          <CardTitle>Daftar Pengguna & Penetapan Peran</CardTitle>
          <CardDescription>
            Peran resmi: <code>student</code>, <code>editor</code>, <code>verifier</code>, dan
            <code>admin</code>. Perubahan dilindungi trigger <code>prevent_role_escalation</code> di database.
          </CardDescription>
        </CardHeader>
        <CardContent class="space-y-3">
          {#if data.users.length > 0}
            {#each data.users as account}
              {@const meta = ROLE_REGISTRY[account.role]}
              <div class="flex flex-col gap-3 rounded-xl border border-border p-4 sm:flex-row sm:items-center sm:justify-between">
                <div class="min-w-0 space-y-1">
                  <div class="flex flex-wrap items-center gap-2">
                    <p class="font-display text-sm font-bold text-foreground">
                      {account.full_name || account.email}
                    </p>
                    <span
                      class={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                    >
                      {account.role}
                    </span>
                  </div>
                  <p class="text-xs text-muted-foreground">
                    {account.email}{account.phone ? ` · ${account.phone}` : ''}
                  </p>
                </div>

                <form method="POST" action="?/updateRole" use:enhance class="flex shrink-0 items-center gap-2">
                  <input type="hidden" name="profile_id" value={account.id} />
                  <label for={`role-${account.id}`} class="sr-only">
                    Pilih peran untuk {account.email}
                  </label>
                  <select
                    id={`role-${account.id}`}
                    name="role"
                    value={account.role}
                    class="min-h-10 rounded-lg border border-input bg-background px-3 text-xs font-semibold"
                  >
                    <option value="student">student</option>
                    <option value="editor">editor</option>
                    <option value="verifier">verifier</option>
                    <option value="admin">admin</option>
                  </select>
                  <Button type="submit" variant="outline" size="sm">Simpan</Button>
                </form>
              </div>
            {/each}
          {:else}
            <EmptyState
              variant="empty"
              title="Belum ada akun terdaftar"
              description="Akun pengguna akan muncul otomatis setelah mendaftar melalui halaman Registrasi."
            />
          {/if}
        </CardContent>
      </Card>
    </TabsContent>
  </Tabs>
</div>
