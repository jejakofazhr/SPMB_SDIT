<script lang="ts">
  import type { HTMLAttributes } from 'svelte/elements';
  import { cn } from '#lib/utils/cn';

  interface Props extends HTMLAttributes<HTMLDivElement> {
    class?: string;
  }

  let { class: className = '', ...restProps }: Props = $props();
</script>

<div
  aria-hidden="true"
  class={cn('animate-pulse rounded-lg bg-emerald-950/10', className)}
  {...restProps}
></div>
