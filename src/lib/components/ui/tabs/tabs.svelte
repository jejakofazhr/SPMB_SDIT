<script lang="ts">
  import { Tabs as TabsPrimitive } from 'bits-ui';
  import type { Snippet } from 'svelte';
  import { cn } from '#lib/utils/cn';

  interface Props {
    value?: string;
    onValueChange?: (value: string) => void;
    class?: string;
    children?: Snippet;
  }

  let {
    value = $bindable(''),
    onValueChange = undefined,
    class: className = '',
    children
  }: Props = $props();
</script>

<TabsPrimitive.Root bind:value {onValueChange} class={cn('w-full', className)}>
  {@render children?.()}
</TabsPrimitive.Root>
