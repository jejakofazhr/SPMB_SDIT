<script lang="ts" module>
  import { tv, type VariantProps } from 'tailwind-variants';

  export const buttonVariants = tv({
    base: 'inline-flex shrink-0 items-center justify-center gap-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-[color,background-color,border-color,transform,box-shadow] duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-[var(--primary-hover)] shadow-xs',
        cta: 'bg-accent text-accent-foreground hover:bg-[var(--accent-hover)] shadow-xs',
        'glass-outline':
          'border border-white/40 bg-white/10 text-white backdrop-blur-sm hover:bg-white/20',
        secondary: 'bg-secondary text-secondary-foreground hover:bg-emerald-100',
        outline: 'border border-border bg-background text-foreground hover:bg-muted',
        ghost: 'text-foreground hover:bg-muted',
        destructive: 'bg-destructive text-destructive-foreground hover:bg-red-700 shadow-xs',
        link: 'text-primary underline-offset-4 hover:underline'
      },
      size: {
        default: 'min-h-11 px-4 py-2.5',
        sm: 'min-h-9 rounded-md px-3 text-xs',
        lg: 'min-h-12 rounded-xl px-6 text-base',
        icon: 'size-11 p-0'
      }
    },
    defaultVariants: {
      variant: 'default',
      size: 'default'
    }
  });

  export type ButtonVariant = VariantProps<typeof buttonVariants>['variant'];
  export type ButtonSize = VariantProps<typeof buttonVariants>['size'];
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAnchorAttributes, HTMLButtonAttributes } from 'svelte/elements';
  import { cn } from '#lib/utils/cn';

  type AnchorProps = HTMLAnchorAttributes & {
    href: string;
    type?: never;
    disabled?: boolean;
  };

  type NativeButtonProps = HTMLButtonAttributes & {
    href?: undefined;
  };

  type Props = (AnchorProps | NativeButtonProps) & {
    variant?: ButtonVariant;
    size?: ButtonSize;
    class?: string;
    pendingLabel?: string;
    children?: Snippet;
  };

  let {
    class: className = '',
    variant = 'default',
    size = 'default',
    href = undefined,
    type = 'button',
    disabled = false,
    pendingLabel,
    children,
    ...restProps
  }: Props = $props();
</script>

{#if href}
  <a
    {href}
    aria-disabled={disabled || undefined}
    tabindex={disabled ? -1 : undefined}
    class={cn(
      buttonVariants({ variant, size }),
      disabled && 'pointer-events-none opacity-50',
      className
    )}
    {...restProps as HTMLAnchorAttributes}
  >
    {@render children?.()}
  </a>
{:else}
  <button
    {type}
    {disabled}
    data-pending-button={pendingLabel ? '' : undefined}
    class={cn(buttonVariants({ variant, size }), className)}
    {...restProps as HTMLButtonAttributes}
  >
    {#if pendingLabel}
      <span data-button-idle class="inline-flex items-center gap-2">{@render children?.()}</span>
      <span data-button-pending role="status">{pendingLabel}</span>
    {:else}
      {@render children?.()}
    {/if}
  </button>
{/if}

<style>
  [data-button-pending], :global(button[data-show-pending]) [data-button-idle] {
    display: none;
  }

  :global(button[data-show-pending]) [data-button-pending] {
    display: inline;
  }
</style>
