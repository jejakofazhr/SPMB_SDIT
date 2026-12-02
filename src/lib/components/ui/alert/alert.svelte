<script lang="ts" module>
  import { tv, type VariantProps } from 'tailwind-variants';

  export const alertVariants = tv({
    base: 'flex items-start gap-3 rounded-xl border p-4 text-sm leading-relaxed',
    variants: {
      variant: {
        default: 'border-border bg-muted text-foreground',
        info: 'border-sky-200 bg-sky-50 text-sky-900',
        success: 'border-emerald-200 bg-emerald-50 text-emerald-900',
        warning: 'border-amber-200 bg-amber-50 text-amber-950',
        destructive: 'border-red-200 bg-red-50 text-red-900'
      }
    },
    defaultVariants: {
      variant: 'default'
    }
  });

  export type AlertVariant = VariantProps<typeof alertVariants>['variant'];
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { cn } from '#lib/utils/cn';

  interface Props extends HTMLAttributes<HTMLDivElement> {
    variant?: AlertVariant;
    title?: string;
    class?: string;
    children?: Snippet;
  }

  let {
    class: className = '',
    variant = 'default',
    title = undefined,
    children,
    ...restProps
  }: Props = $props();
</script>

<div
  role={variant === 'destructive' ? 'alert' : 'status'}
  class={cn(alertVariants({ variant }), className)}
  {...restProps}
>
  <div class="min-w-0 flex-1 space-y-1">
    {#if title}
      <p class="font-semibold">{title}</p>
    {/if}
    <div>{@render children?.()}</div>
  </div>
</div>
