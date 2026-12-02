<script lang="ts">
  import type { Component } from 'svelte';
  import { cn } from '#lib/utils/cn';

  interface Props {
    label: string;
    value: string;
    hint?: string;
    progress?: number;
    variant?: 'surface' | 'band';
    icon?: Component<{ class?: string; strokeWidth?: number; 'aria-hidden'?: 'true' | 'false' }>;
    class?: string;
  }

  let {
    label,
    value,
    hint = undefined,
    progress = undefined,
    variant = 'surface',
    icon: Icon = undefined,
    class: className = ''
  }: Props = $props();

  const clampedProgress = $derived(
    progress === undefined ? undefined : Math.max(0, Math.min(100, progress))
  );
</script>

<div
  class={cn(
    'rounded-xl border p-5',
    variant === 'band'
      ? 'border-white/15 bg-white/10 text-white'
      : 'border-border bg-card text-card-foreground',
    className
  )}
>
  <div class="flex items-start justify-between gap-3">
    <div class="space-y-1">
      <p
        class={cn(
          'text-xs font-semibold uppercase tracking-[0.06em]',
          variant === 'band' ? 'text-emerald-100' : 'text-muted-foreground'
        )}
      >
        {label}
      </p>
      <p class="font-display text-2xl font-extrabold tabular-nums sm:text-3xl">{value}</p>
    </div>

    {#if Icon}
      <div
        class={cn(
          'flex size-11 shrink-0 items-center justify-center rounded-xl border',
          variant === 'band'
            ? 'border-white/20 bg-white/10 text-amber-300'
            : 'border-emerald-100 bg-secondary text-primary'
        )}
      >
        <Icon class="size-5" strokeWidth={1.75} aria-hidden="true" />
      </div>
    {/if}
  </div>

  {#if clampedProgress !== undefined}
    <div class="mt-4 space-y-1.5">
      <div
        role="progressbar"
        aria-valuenow={clampedProgress}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label}
        class={cn(
          'h-2 w-full overflow-hidden rounded-full',
          variant === 'band' ? 'bg-white/20' : 'bg-muted'
        )}
      >
        <div
          class={cn(
            'h-full rounded-full transition-all',
            variant === 'band' ? 'bg-accent' : 'bg-primary'
          )}
          style={`width: ${clampedProgress}%`}
        ></div>
      </div>
    </div>
  {/if}

  {#if hint}
    <p
      class={cn(
        'mt-3 text-xs leading-relaxed',
        variant === 'band' ? 'text-emerald-100/90' : 'text-muted-foreground'
      )}
    >
      {hint}
    </p>
  {/if}
</div>
