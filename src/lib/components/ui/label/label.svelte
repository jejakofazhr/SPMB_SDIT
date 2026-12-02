<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLLabelAttributes } from 'svelte/elements';
  import { cn } from '#lib/utils/cn';

  interface Props extends HTMLLabelAttributes {
    class?: string;
    children?: Snippet;
  }

  let { class: className = '', children, ...restProps }: Props = $props();
</script>

<label
  class={cn('block text-sm font-semibold leading-snug text-foreground', className)}
  {...restProps}
>
  {@render children?.()}
</label>
