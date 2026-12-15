<script lang="ts">
  import '@fontsource/poppins/latin-400.css';
  import '@fontsource/poppins/latin-500.css';
  import '@fontsource/poppins/latin-600.css';
  import '@fontsource/poppins/latin-700.css';
  import '@fontsource/poppins/latin-800.css';
  import '../app.css';
  import { navigating } from '$app/state';
  import { PUBLIC_SUPABASE_URL } from '$app/env/public';
  import type { Snippet } from 'svelte';

  interface Props {
    children?: Snippet;
  }

  let { children }: Props = $props();

  function resolveOrigin(rawUrl: string | undefined): string {
    try {
      return rawUrl ? new URL(rawUrl).origin : '';
    } catch {
      return '';
    }
  }

  const supabaseOrigin = resolveOrigin(PUBLIC_SUPABASE_URL);
  let showNavigationStatus = $state(false);

  $effect(() => {
    if (!navigating.to || navigating.willUnload) {
      showNavigationStatus = false;
      return;
    }
    const timeout = setTimeout(() => (showNavigationStatus = true), 150);
    return () => clearTimeout(timeout);
  });
</script>

<svelte:head>
  {#if supabaseOrigin}
    <link rel="preconnect" href={supabaseOrigin} crossorigin="anonymous" />
    <link rel="dns-prefetch" href={supabaseOrigin} />
  {/if}
</svelte:head>

<div role="status" aria-live="polite" class="pointer-events-none fixed inset-x-0 top-3 z-[100] flex justify-center">
  {#if showNavigationStatus}
    <span class="rounded-lg border border-border bg-card px-4 py-2 text-sm font-semibold text-foreground shadow-md">
      Memuat halaman…
    </span>
  {/if}
</div>

{@render children?.()}
