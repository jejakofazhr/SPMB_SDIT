<script lang="ts">
  import type { HTMLInputAttributes } from 'svelte/elements';
  import { cn } from '#lib/utils/cn';

  interface Props extends HTMLInputAttributes {
    value?: string | number | null;
    class?: string;
  }

  let {
    class: className = '',
    value = $bindable(''),
    type = 'text',
    ...restProps
  }: Props = $props();
</script>

<input
  {type}
  bind:value
  class={cn(
    'flex min-h-11 w-full rounded-lg border border-input bg-background px-3.5 py-2 text-sm text-foreground placeholder:text-muted-foreground transition-colors focus-visible:border-ring focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring/40 aria-[invalid=true]:border-destructive disabled:opacity-50',
    className
  )}
  {...restProps}
/>
