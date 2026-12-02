<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { cn } from '#lib/utils/cn';

  interface Props extends HTMLAttributes<HTMLHeadingElement> {
    as?: 'h1' | 'h2' | 'h3' | 'h4';
    class?: string;
    children?: Snippet;
  }

  let { as = 'h3', class: className = '', children, ...restProps }: Props = $props();

  const classes = $derived(cn('font-display text-lg font-bold leading-snug tracking-tight', className));
</script>

{#if as === 'h1'}
  <h1 class={classes} {...restProps}>{@render children?.()}</h1>
{:else if as === 'h2'}
  <h2 class={classes} {...restProps}>{@render children?.()}</h2>
{:else if as === 'h4'}
  <h4 class={classes} {...restProps}>{@render children?.()}</h4>
{:else}
  <h3 class={classes} {...restProps}>{@render children?.()}</h3>
{/if}
