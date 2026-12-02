<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { cn } from '#lib/utils/cn';

  interface Props extends HTMLAttributes<HTMLDivElement> {
    class?: string;
    children?: Snippet;
  }

  let { class: className = '', children, ...restProps }: Props = $props();
</script>

<div
  class={cn('min-w-0 rounded-xl border border-border bg-card text-card-foreground', className)}
  {...restProps}
>
  {@render children?.()}
</div>
