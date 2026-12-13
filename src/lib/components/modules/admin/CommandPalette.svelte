<script lang="ts">
  import { goto } from '$app/navigation';
  import { Dialog } from 'bits-ui';
  import { ArrowRight, LoaderCircle, Search, X } from '@lucide/svelte';
  import { filterAdminNavByRole } from '#lib/config/navigation';
  import type { UserRole } from '#lib/types/database.types';
  import type { AdminSearchResultItem } from '#lib/types/admin.types';

  interface Props {
    role: UserRole;
    yearId: string | null;
    navHref: (href: string) => string;
    open?: boolean;
  }

  let { role, yearId, navHref, open = $bindable(false) }: Props = $props();

  let query = $state('');
  let remoteItems = $state<AdminSearchResultItem[]>([]);
  let searching = $state(false);
  let activeIndex = $state(0);

  const navItems = $derived(
    filterAdminNavByRole(role).flatMap((group) =>
      group.items.map((item) => ({
        id: `nav-${item.href}`,
        group: `Menu · ${group.label}`,
        title: item.label,
        subtitle: item.href,
        href: navHref(item.href)
      }))
    )
  );

  const filteredNavItems = $derived.by(() => {
    const q = query.trim().toLowerCase();
    if (!q) return navItems;
    return navItems.filter(
      (item) => item.title.toLowerCase().includes(q) || item.group.toLowerCase().includes(q)
    );
  });

  const combinedItems = $derived([...remoteItems, ...filteredNavItems]);

  $effect(() => {
    const trimmed = query.trim();
    activeIndex = 0;

    if (!open || trimmed.length < 2) {
      remoteItems = [];
      searching = false;
      return;
    }

    const params = new URLSearchParams({ q: trimmed });
    if (yearId !== null) params.set('year', yearId);
    remoteItems = [];
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      searching = true;
      try {
        const res = await fetch(`/api/admin/search?${params}`, {
          signal: controller.signal
        });
        if (res.ok) {
          const payload = (await res.json()) as { items?: AdminSearchResultItem[] };
          remoteItems = payload.items ?? [];
        }
      } catch {
        // Ignore aborted searches when query changes rapidly.
      } finally {
        searching = false;
      }
    }, 220);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  });

  function handleGlobalKeydown(event: KeyboardEvent) {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      open = !open;
    }
  }

  function handleInputKeydown(event: KeyboardEvent) {
    if (combinedItems.length === 0) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      activeIndex = (activeIndex + 1) % combinedItems.length;
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      activeIndex = (activeIndex - 1 + combinedItems.length) % combinedItems.length;
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const target = combinedItems[activeIndex];
      if (target) navigateTo(target.href);
    }
  }

  function navigateTo(href: string) {
    open = false;
    query = '';
    void goto(href);
  }
</script>

<svelte:window onkeydown={handleGlobalKeydown} />

<Dialog.Root bind:open>
  <Dialog.Portal>
    <Dialog.Overlay class="fixed inset-0 z-50 bg-[#022c22]/60 backdrop-blur-[2px]" />
    <Dialog.Content
      class="fixed left-1/2 top-[12%] z-50 w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 overflow-hidden rounded-2xl border border-border bg-card shadow-2xl focus-visible:outline-none"
    >
      <Dialog.Title class="sr-only">Command Palette Pencarian Cepat Admin</Dialog.Title>
      <Dialog.Description class="sr-only">
        Cari menu CMS, berita, guru, atau pendaftar SPMB berdasarkan nama, NISN, atau nomor registrasi.
      </Dialog.Description>

      <div class="flex items-center gap-3 border-b border-border px-4 py-3">
        {#if searching}
          <LoaderCircle class="size-4 shrink-0 animate-spin text-primary" strokeWidth={1.75} aria-hidden="true" />
        {:else}
          <Search class="size-4 shrink-0 text-muted-foreground" strokeWidth={1.75} aria-hidden="true" />
        {/if}
        <label for="cmd-palette-input" class="sr-only">Cari menu atau data</label>
        <input
          id="cmd-palette-input"
          type="search"
          bind:value={query}
          onkeydown={handleInputKeydown}
          placeholder="Ketik menu, nama pendaftar, NISN, SPMB-2026-..., atau berita..."
          class="h-9 flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
        />
        <Dialog.Close
          aria-label="Tutup pencarian cepat"
          class="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <X class="size-4" strokeWidth={1.75} aria-hidden="true" />
        </Dialog.Close>
      </div>

      <div class="max-h-96 overflow-y-auto p-2">
        {#if combinedItems.length > 0}
          <ul role="listbox" aria-label="Hasil pencarian cepat" class="space-y-1">
            {#each combinedItems as item, idx}
              <li>
                <button
                  type="button"
                  role="option"
                  aria-selected={idx === activeIndex}
                  onclick={() => navigateTo(item.href)}
                  onmouseenter={() => {
                    activeIndex = idx;
                  }}
                  class={`flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left transition-colors ${
                    idx === activeIndex
                      ? 'bg-secondary text-secondary-foreground'
                      : 'text-foreground hover:bg-muted/70'
                  }`}
                >
                  <div class="min-w-0">
                    <p class="text-[10px] font-bold uppercase tracking-[0.06em] text-primary">
                      {item.group}
                    </p>
                    <p class="truncate font-display text-sm font-bold">{item.title}</p>
                    <p class="truncate text-xs text-muted-foreground">{item.subtitle}</p>
                  </div>
                  <ArrowRight class="size-4 shrink-0 opacity-60" strokeWidth={1.75} aria-hidden="true" />
                </button>
              </li>
            {/each}
          </ul>
        {:else}
          <div class="px-4 py-10 text-center text-sm text-muted-foreground">
            Tidak ada hasil yang cocok untuk "{query}".
          </div>
        {/if}
      </div>

      <div class="flex items-center justify-between border-t border-border bg-muted/50 px-4 py-2 text-[11px] text-muted-foreground">
        <span>Navigasi: Panah Atas/Bawah · Enter untuk buka</span>
        <span>Esc untuk tutup</span>
      </div>
    </Dialog.Content>
  </Dialog.Portal>
</Dialog.Root>
