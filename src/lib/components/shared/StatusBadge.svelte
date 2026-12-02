<script lang="ts">
  import { STATUS_REGISTRY, type SystemStatus } from '#lib/config/status-registry';
  import { cn } from '#lib/utils/cn';

  interface Props {
    status: SystemStatus;
    showDot?: boolean;
    class?: string;
  }

  let { status, showDot = true, class: className = '' }: Props = $props();

  const meta = $derived(STATUS_REGISTRY[status]);
</script>

<span
  class={cn(
    'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap',
    meta.badgeClass,
    className
  )}
>
  {#if showDot}
    <span class={cn('size-1.5 shrink-0 rounded-full', meta.dotClass)} aria-hidden="true"></span>
  {/if}
  <span>{meta.label}</span>
</span>
