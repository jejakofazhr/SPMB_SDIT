<script lang="ts">
  import { Tabs as TabsPrimitive } from 'bits-ui';
  import type { Snippet } from 'svelte';
  import { cn } from '#lib/utils/cn';

  interface Props {
    value: string;
    class?: string;
    children?: Snippet;
  }

  let { value, class: className = '', children }: Props = $props();
</script>

<TabsPrimitive.Content {value} class={cn('mt-4 focus-visible:outline-none', className)}>
  {@render children?.()}
</TabsPrimitive.Content>
