<script lang="ts">
  import { ImageOff } from '@lucide/svelte';
  import { cn } from '#lib/utils/cn';
  import { Skeleton } from '#lib/components/ui/skeleton';

  interface Props {
    src?: string | null;
    alt: string;
    width?: number;
    height?: number;
    aspectClass?: string;
    fallbackLabel?: string;
    priority?: 'high' | 'auto';
    zoomOnHover?: boolean;
    class?: string;
  }

  let {
    src = null,
    alt,
    width = 800,
    height = 600,
    aspectClass = 'aspect-[4/3]',
    fallbackLabel = '[Foto]',
    priority = 'auto',
    zoomOnHover = false,
    class: className = ''
  }: Props = $props();

  let loaded = $state(false);
  let errored = $state(false);

  $effect(() => {
    src;
    loaded = false;
    errored = false;
  });

  const hasValidSrc = $derived(Boolean(src && src.trim().length > 0 && !errored));
</script>

<div
  class={cn(
    'relative overflow-hidden rounded-xl border border-border bg-secondary/70',
    aspectClass,
    className
  )}
>
  {#if hasValidSrc && src}
    {#if !loaded}
      <Skeleton class="absolute inset-0 h-full w-full rounded-none" />
    {/if}
    <img
      {src}
      {alt}
      {width}
      {height}
      loading={priority === 'high' ? 'eager' : 'lazy'}
      fetchpriority={priority === 'high' ? 'high' : undefined}
      decoding="async"
      onload={() => {
        loaded = true;
      }}
      onerror={() => {
        errored = true;
      }}
      class={cn(
        'h-full w-full object-cover',
        zoomOnHover
          ? 'transition-[opacity,transform] duration-300 ease-out group-hover:scale-[1.03]'
          : 'transition-opacity duration-200',
        loaded ? 'opacity-100' : 'opacity-0'
      )}
    />
  {:else}
    <div
      role="img"
      aria-label={alt}
      class="flex h-full w-full flex-col items-center justify-center gap-2 px-4 text-center text-secondary-foreground"
    >
      <ImageOff class="size-6 opacity-70" strokeWidth={1.75} aria-hidden="true" />
      <span class="text-xs font-semibold tracking-wide">{fallbackLabel}</span>
    </div>
  {/if}
</div>
