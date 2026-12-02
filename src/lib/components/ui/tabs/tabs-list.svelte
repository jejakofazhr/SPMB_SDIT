<script lang="ts">
  import { Tabs as TabsPrimitive } from 'bits-ui';
  import type { Snippet } from 'svelte';
  import { cn } from '#lib/utils/cn';

  interface Props {
    class?: string;
    children?: Snippet;
  }

  let { class: className = '', children }: Props = $props();
</script>

<TabsPrimitive.List
  class={cn(
    'inline-flex max-w-full flex-wrap items-center gap-1 rounded-xl border border-border bg-muted p-1',
    className
  )}
>
  {@render children?.()}
</TabsPrimitive.List>
