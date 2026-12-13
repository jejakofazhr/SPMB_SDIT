<script lang="ts">
  import '@fontsource/poppins/latin-400.css';
  import '@fontsource/poppins/latin-500.css';
  import '@fontsource/poppins/latin-600.css';
  import '@fontsource/poppins/latin-700.css';
  import '@fontsource/poppins/latin-800.css';
  import '../app.css';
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
</script>

<svelte:head>
  {#if supabaseOrigin}
    <link rel="preconnect" href={supabaseOrigin} crossorigin="anonymous" />
    <link rel="dns-prefetch" href={supabaseOrigin} />
  {/if}
</svelte:head>

{@render children?.()}
