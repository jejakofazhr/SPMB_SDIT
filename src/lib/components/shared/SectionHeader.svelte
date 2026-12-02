<script lang="ts">
  import { cn } from '#lib/utils/cn';
  import { Button } from '#lib/components/ui/button';

  interface Props {
    eyebrow?: string;
    title: string;
    subtitle?: string;
    align?: 'left' | 'center';
    headingLevel?: 'h1' | 'h2';
    actionLabel?: string;
    actionHref?: string;
    class?: string;
  }

  let {
    eyebrow = undefined,
    title,
    subtitle = undefined,
    align = 'left',
    headingLevel = 'h2',
    actionLabel = undefined,
    actionHref = undefined,
    class: className = ''
  }: Props = $props();
</script>

<div
  class={cn(
    'flex flex-col gap-4',
    align === 'center'
      ? 'items-center text-center'
      : 'sm:flex-row sm:items-end sm:justify-between',
    className
  )}
>
  <div class={cn('max-w-2xl space-y-2', align === 'center' && 'mx-auto')}>
    {#if eyebrow}
      <p class="text-xs font-semibold uppercase tracking-[0.08em] text-primary">
        {eyebrow}
      </p>
    {/if}

    {#if headingLevel === 'h1'}
      <h1 class="font-display text-2xl font-bold leading-tight tracking-tight text-foreground sm:text-3xl">
        {title}
      </h1>
    {:else}
      <h2 class="font-display text-2xl font-bold leading-tight tracking-tight text-foreground sm:text-3xl">
        {title}
      </h2>
    {/if}

    {#if subtitle}
      <p class="text-[15px] leading-relaxed text-muted-foreground">
        {subtitle}
      </p>
    {/if}
  </div>

  {#if actionLabel && actionHref}
    <div class="shrink-0">
      <Button href={actionHref} variant="outline" size="default">
        {actionLabel}
      </Button>
    </div>
  {/if}
</div>
