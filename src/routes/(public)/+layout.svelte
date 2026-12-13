<script lang="ts">
  import type { Snippet } from 'svelte';
  import { PublicFooter, PublicNavbar } from '#lib/components/modules/public';
  import type { LayoutData } from './$types';

  interface Props {
    data: LayoutData;
    children?: Snippet;
  }

  let { data, children }: Props = $props();
</script>

<div class="flex min-h-screen flex-col bg-background text-foreground">
  <PublicNavbar settings={data.settings} profile={data.profile} />
  <main class="flex-1">
    {@render children?.()}
  </main>
  <PublicFooter settings={data.settings} />
</div>
