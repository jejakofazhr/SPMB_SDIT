<script lang="ts">
  import { AlertCircle, FolderOpen, RefreshCw } from '@lucide/svelte';
  import { Button } from '#lib/components/ui/button';
  import { Skeleton } from '#lib/components/ui/skeleton';
  import { cn } from '#lib/utils/cn';

  interface Props {
    variant?: 'empty' | 'loading' | 'error';
    title?: string;
    description?: string;
    actionLabel?: string;
    actionHref?: string;
    onAction?: () => void;
    class?: string;
  }

  let {
    variant = 'empty',
    title = undefined,
    description = undefined,
    actionLabel = undefined,
    actionHref = undefined,
    onAction = undefined,
    class: className = ''
  }: Props = $props();

  const resolvedTitle = $derived(
    title ??
      (variant === 'error'
        ? 'Gagal memuat data'
        : variant === 'loading'
          ? 'Memuat data'
          : 'Belum ada data tersedia')
  );

  const resolvedDescription = $derived(
    description ??
      (variant === 'error'
        ? 'Terjadi kendala saat mengambil data. Periksa koneksi lalu coba lagi.'
        : variant === 'loading'
          ? 'Sedang menyiapkan informasi terbaru.'
          : 'Data akan tampil di sini setelah ditambahkan melalui panel pengelolaan.')
  );
</script>

{#if variant === 'loading'}
  <div
    role="status"
    aria-live="polite"
    aria-label={resolvedTitle}
    class={cn('rounded-xl border border-border bg-card p-6', className)}
  >
    <div class="space-y-3">
      <Skeleton class="h-5 w-44" />
      <Skeleton class="h-4 w-full max-w-md" />
      <div class="grid gap-3 pt-2 sm:grid-cols-2">
        <Skeleton class="h-20 w-full" />
        <Skeleton class="h-20 w-full" />
      </div>
    </div>
  </div>
{:else}
  <div
    role={variant === 'error' ? 'alert' : 'status'}
    class={cn(
      'flex flex-col items-center justify-center rounded-xl border px-6 py-10 text-center',
      variant === 'error'
        ? 'border-red-200 bg-red-50/70 text-red-950'
        : 'border-dashed border-border bg-muted/60 text-foreground',
      className
    )}
  >
    <div
      class={cn(
        'mb-3 flex size-12 items-center justify-center rounded-xl border',
        variant === 'error'
          ? 'border-red-200 bg-white text-destructive'
          : 'border-border bg-background text-primary'
      )}
    >
      {#if variant === 'error'}
        <AlertCircle class="size-6" strokeWidth={1.75} aria-hidden="true" />
      {:else}
        <FolderOpen class="size-6" strokeWidth={1.75} aria-hidden="true" />
      {/if}
    </div>

    <h3 class="font-display text-base font-bold">{resolvedTitle}</h3>
    <p
      class={cn(
        'mt-1 max-w-md text-sm leading-relaxed',
        variant === 'error' ? 'text-red-900/80' : 'text-muted-foreground'
      )}
    >
      {resolvedDescription}
    </p>

    {#if actionLabel && actionHref}
      <div class="mt-5">
        <Button href={actionHref} variant={variant === 'error' ? 'destructive' : 'outline'}>
          {actionLabel}
        </Button>
      </div>
    {:else if actionLabel && onAction}
      <div class="mt-5">
        <Button
          type="button"
          onclick={onAction}
          variant={variant === 'error' ? 'destructive' : 'outline'}
        >
          {#if variant === 'error'}
            <RefreshCw class="size-4" strokeWidth={1.75} aria-hidden="true" />
          {/if}
          {actionLabel}
        </Button>
      </div>
    {/if}
  </div>
{/if}
