<script lang="ts">
  import { ExternalLink, LogOut, Menu, Search, X } from '@lucide/svelte';
  import type { Snippet } from 'svelte';
  import { page } from '$app/state';
  import { CommandPalette } from '#lib/components/modules/admin';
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
  let commandOpen = $state(false);

  const activeRole = $derived<UserRole>(data.profile?.role ?? 'admin');
  const navGroups = $derived(filterAdminNavByRole(activeRole));
  const roleMeta = $derived(ROLE_REGISTRY[activeRole]);

  const yearId = $derived((page.data.year as { id: string } | null)?.id ?? page.url.searchParams.get('year'));

  function navHref(href: string) {
    return yearId && (href === '/admin' || href === '/admin/spmb/pendaftar')
      ? `${href}?year=${encodeURIComponent(yearId)}` : href;
  }

  function isNavActive(href: string): boolean {
    if (href === '/admin') return page.url.pathname === '/admin';
    return page.url.pathname === href || page.url.pathname.startsWith(`${href}/`);
  }

  function handleWindowKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape' && sidebarOpen) {
      sidebarOpen = false;
    }
  }
</script>

{#snippet adminNav(label: string)}
  <nav aria-label={label} class="space-y-5">
    {#each navGroups as group}
      <div class="space-y-1.5">
        <p class="px-2.5 text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground">
          {group.label}
        </p>
        <ul class="space-y-1">
          {#each group.items as item}
            {@const active = isNavActive(item.href)}
            <li>
              {#if item.milestone <= 3}
                <a
                  href={navHref(item.href)}
                  onclick={() => (sidebarOpen = false)}
                  aria-current={active ? 'page' : undefined}
                  class={`flex min-h-11 items-center justify-between gap-2 rounded-lg px-2.5 text-sm font-medium transition-colors ${
                    active
                      ? 'bg-secondary font-semibold text-secondary-foreground ring-1 ring-inset ring-primary/20'
                      : 'text-card-foreground hover:bg-muted'
                  }`}
                >
                  <span class="truncate">{item.label}</span>
                  {#if item.badge}
                    <span class="shrink-0 rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold text-accent-foreground">
                      {item.badge}
                    </span>
                  {/if}
                </a>
              {:else}
                <div
                  class="flex min-h-11 items-center justify-between gap-2 rounded-lg px-2.5 text-sm text-muted-foreground"
                >
                  <span class="truncate">{item.label}</span>
                  <span class="shrink-0 rounded-full border border-border px-2 py-0.5 text-[10px] font-semibold">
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
{/snippet}

{#snippet logoutForm()}
  <form method="POST" action="/auth/logout">
    <Button type="submit" variant="outline" size="sm" class="w-full">
      <LogOut class="size-3.5" strokeWidth={1.75} aria-hidden="true" />
      Keluar
    </Button>
  </form>
{/snippet}

<svelte:window onkeydown={handleWindowKeydown} />

<div class="min-h-screen bg-workspace lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
  <aside class="hidden flex-col justify-between border-r border-border bg-card p-4 text-card-foreground lg:sticky lg:top-0 lg:flex lg:h-screen lg:overflow-y-auto">
    <div class="space-y-6">
      <div class="flex items-center gap-3 border-b border-border pb-4">
        <img
          src={SCHOOL_IDENTITY.logoUrl}
          alt={`Logo ${SCHOOL_IDENTITY.name}`}
          width="40"
          height="40"
          decoding="async"
          class="size-10 shrink-0 rounded-xl bg-white object-contain p-1"
        />
        <div class="min-w-0">
          <p class="truncate font-display text-sm font-bold text-card-foreground">
            {SCHOOL_IDENTITY.shortName}
          </p>
          <p class="truncate text-xs text-muted-foreground">Panel Admin Terpadu</p>
        </div>
      </div>

      {@render adminNav("Sidebar Admin")}
    </div>

    <div class="mt-6 space-y-3 border-t border-border pt-4">
      <div class="rounded-xl bg-muted p-3">
        <p class="truncate text-sm font-semibold text-card-foreground">
          {data.profile?.full_name || data.user?.email || 'Staf Sekolah'}
        </p>
        <p class="text-xs text-muted-foreground">{roleMeta.label}</p>
      </div>
      <div class="grid grid-cols-2 gap-2">
        <Button href="/" variant="outline" size="sm">
          <ExternalLink class="size-3.5" strokeWidth={1.75} aria-hidden="true" />
          Publik
        </Button>
        {@render logoutForm()}
      </div>
    </div>
  </aside>

  <div class="flex min-h-screen min-w-0 flex-col">
    <header class="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-border bg-background px-4 py-3 lg:px-8">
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
        <span class="font-display text-sm font-bold text-foreground">CMS & SPMB Admin</span>
      </div>

      <div class="flex items-center gap-2">
        <button
          type="button"
          onclick={() => {
            commandOpen = true;
          }}
          class="inline-flex min-h-9 items-center gap-2 rounded-lg border border-border bg-muted/60 px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <Search class="size-3.5" strokeWidth={1.75} aria-hidden="true" />
          <span class="hidden sm:inline">Cari cepat...</span>
          <kbd class="rounded border border-border bg-background px-1.5 py-0.5 font-mono text-[10px] font-semibold">
            Ctrl+K
          </kbd>
        </button>
        <a
          href="/"
          class="hidden items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-muted-foreground hover:bg-muted hover:text-foreground sm:inline-flex"
        >
          <ExternalLink class="size-3.5" strokeWidth={1.75} aria-hidden="true" />
          Lihat Situs
        </a>
        <span
          class={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${roleMeta.badgeClass}`}
        >
          {roleMeta.label}
        </span>
      </div>
    </header>

    {#if sidebarOpen}
      <div class="border-b border-border bg-card p-4 text-card-foreground lg:hidden">
        {@render adminNav("Sidebar Admin Mobile")}

        <div class="mt-4 border-t border-border pt-3">
          {@render logoutForm()}
        </div>
      </div>
    {/if}

    <main class="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
      {@render children?.()}
    </main>
  </div>
</div>

<CommandPalette {yearId} {navHref} role={activeRole} bind:open={commandOpen} />
