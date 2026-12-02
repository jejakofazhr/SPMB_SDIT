<script lang="ts">
  import { LogOut, Menu, X } from '@lucide/svelte';
  import type { Snippet } from 'svelte';
  import { page } from '$app/state';
  import { Button } from '#lib/components/ui/button';
  import { filterAdminNavByRole, SCHOOL_IDENTITY } from '#lib/config/navigation';
  import { ROLE_REGISTRY } from '#lib/config/status-registry';
  import type { UserRole } from '#lib/types/database.types';
  import type { LayoutData } from './$types';

  interface Props {
    data: LayoutData;
    children?: Snippet;
  }

  let { data, children }: Props = $props();
  let sidebarOpen = $state(false);

  const activeRole = $derived<UserRole>(data.profile?.role ?? 'admin');
  const navGroups = $derived(filterAdminNavByRole(activeRole));
  const roleMeta = $derived(ROLE_REGISTRY[activeRole]);

  function handleWindowKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape' && sidebarOpen) {
      sidebarOpen = false;
    }
  }
</script>

<svelte:window onkeydown={handleWindowKeydown} />

<div class="min-h-screen bg-muted lg:grid lg:grid-cols-[260px_1fr]">
  <aside class="hidden flex-col justify-between bg-[#0a362c] p-5 text-emerald-50 lg:flex">
    <div class="space-y-6">
      <div class="flex items-center gap-3 border-b border-white/15 pb-4">
        <span class="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-[11px] font-bold text-white">
          [LOGO]
        </span>
        <div class="min-w-0">
          <p class="truncate font-display text-sm font-bold text-white">
            {SCHOOL_IDENTITY.shortName}
          </p>
          <p class="truncate text-xs text-emerald-200/80">Panel Admin Terpadu</p>
        </div>
      </div>

      <nav aria-label="Sidebar Admin" class="space-y-5">
        {#each navGroups as group}
          <div class="space-y-1.5">
            <p class="px-2.5 text-[11px] font-bold uppercase tracking-[0.08em] text-emerald-300/80">
              {group.label}
            </p>
            <ul class="space-y-1">
              {#each group.items as item}
                <li>
                  {#if item.milestone === 1}
                    <a
                      href={item.href}
                      aria-current={page.url.pathname === item.href ? 'page' : undefined}
                      class={`flex min-h-10 items-center justify-between rounded-lg px-2.5 text-sm font-medium transition-colors ${
                        page.url.pathname === item.href
                          ? 'bg-primary text-white'
                          : 'text-emerald-100/90 hover:bg-white/10'
                      }`}
                    >
                      <span>{item.label}</span>
                    </a>
                  {:else}
                    <div
                      class="flex min-h-10 items-center justify-between rounded-lg px-2.5 text-sm text-emerald-200/60"
                    >
                      <span>{item.label}</span>
                      <span class="rounded-full border border-white/15 px-2 py-0.5 text-[10px] font-semibold">
                        Tahap M{item.milestone}
                      </span>
                    </div>
                  {/if}
                </li>
              {/each}
            </ul>
          </div>
        {/each}
      </nav>
    </div>

    <div class="space-y-3 border-t border-white/15 pt-4">
      <div class="rounded-xl bg-white/10 p-3">
        <p class="truncate text-sm font-semibold text-white">
          {data.profile?.full_name || data.user?.email || 'Staf Sekolah'}
        </p>
        <p class="text-xs text-emerald-200/80">{roleMeta.label}</p>
      </div>
      <form method="POST" action="/auth/logout">
        <Button type="submit" variant="glass-outline" size="sm" class="w-full">
          <LogOut class="size-4" strokeWidth={1.75} aria-hidden="true" />
          Keluar
        </Button>
      </form>
    </div>
  </aside>

  <div class="flex min-h-screen flex-col">
    <header class="flex items-center justify-between border-b border-border bg-background px-4 py-3 lg:px-8">
      <div class="flex items-center gap-3">
        <button
          type="button"
          onclick={() => {
            sidebarOpen = !sidebarOpen;
          }}
          aria-expanded={sidebarOpen}
          aria-label={sidebarOpen ? 'Tutup menu sidebar' : 'Buka menu sidebar'}
          class="inline-flex size-10 items-center justify-center rounded-lg border border-border lg:hidden"
        >
          {#if sidebarOpen}
            <X class="size-5" strokeWidth={1.75} aria-hidden="true" />
          {:else}
            <Menu class="size-5" strokeWidth={1.75} aria-hidden="true" />
          {/if}
        </button>
        <span class="font-display text-sm font-bold text-foreground">Dashboard Admin</span>
      </div>

      <span class={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${roleMeta.badgeClass}`}>
        {roleMeta.label}
      </span>
    </header>

    {#if sidebarOpen}
      <div class="border-b border-border bg-[#0a362c] p-4 text-emerald-50 lg:hidden">
        <nav aria-label="Sidebar Admin Mobile" class="space-y-4">
          {#each navGroups as group}
            <div class="space-y-1">
              <p class="text-[11px] font-bold uppercase tracking-[0.08em] text-emerald-300/80">
                {group.label}
              </p>
              {#each group.items as item}
                {#if item.milestone === 1}
                  <a
                    href={item.href}
                    onclick={() => {
                      sidebarOpen = false;
                    }}
                    class="flex min-h-10 items-center rounded-lg bg-primary px-3 text-sm font-semibold text-white"
                  >
                    {item.label}
                  </a>
                {:else}
                  <div class="flex min-h-9 items-center justify-between px-3 text-xs text-emerald-200/70">
                    <span>{item.label}</span>
                    <span>Tahap M{item.milestone}</span>
                  </div>
                {/if}
              {/each}
            </div>
          {/each}
        </nav>
      </div>
    {/if}

    <main class="flex-1 p-4 sm:p-6 lg:p-8">
      {@render children?.()}
    </main>
  </div>
</div>
