<script lang="ts">
  import { AlertTriangle, Check, Clock, XCircle } from '@lucide/svelte';
  import type { RegistrationStatus } from '#lib/types/database.types';

  interface Props {
    status: RegistrationStatus;
  }

  let { status }: Props = $props();

  const steps = $derived.by(() => {
    const isRevision = status === 'revision_needed';
    const isRejected = status === 'rejected';
    const isAccepted = status === 'accepted';
    const isVerifiedOrFinal = status === 'verified' || isAccepted || isRejected;
    const isSubmittedOrLater = status !== 'draft';

    return [
      {
        key: 'draft',
        label: 'Draf Formulir',
        state: isSubmittedOrLater ? 'done' : 'current'
      },
      {
        key: 'verification',
        label: isRevision ? 'Perlu Revisi' : 'Menunggu Verifikasi',
        state: isVerifiedOrFinal ? 'done' : isRevision ? 'warning' : isSubmittedOrLater ? 'current' : 'upcoming'
      },
      {
        key: 'verified',
        label: 'Terverifikasi',
        state: isAccepted || isRejected ? 'done' : status === 'verified' ? 'current' : 'upcoming'
      },
      {
        key: 'decision',
        label: isAccepted ? 'Diterima' : isRejected ? 'Ditolak' : 'Keputusan Panitia',
        state: isAccepted ? 'done' : isRejected ? 'error' : 'upcoming'
      }
    ] as const;
  });
</script>

<ol aria-label="Tahap verifikasi pendaftaran SPMB" class="grid gap-3 sm:grid-cols-4">
  {#each steps as step, index}
    <li
      class={`flex items-center gap-3 rounded-xl border p-3.5 ${
        step.state === 'done'
          ? 'border-emerald-200 bg-emerald-50/70 text-emerald-950'
          : step.state === 'current'
            ? 'border-primary bg-secondary text-secondary-foreground'
            : step.state === 'warning'
              ? 'border-amber-300 bg-amber-50 text-amber-950'
              : step.state === 'error'
                ? 'border-red-300 bg-red-50 text-red-950'
                : 'border-border bg-muted/40 text-muted-foreground'
      }`}
    >
      <span
        class={`flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
          step.state === 'done'
            ? 'bg-primary text-white'
            : step.state === 'current'
              ? 'bg-primary text-white'
              : step.state === 'warning'
                ? 'bg-accent text-accent-foreground'
                : step.state === 'error'
                  ? 'bg-destructive text-white'
                  : 'border border-border bg-background text-muted-foreground'
        }`}
      >
        {#if step.state === 'done'}
          <Check class="size-4" strokeWidth={2.25} aria-hidden="true" />
        {:else if step.state === 'warning'}
          <AlertTriangle class="size-4" strokeWidth={2} aria-hidden="true" />
        {:else if step.state === 'error'}
          <XCircle class="size-4" strokeWidth={2} aria-hidden="true" />
        {:else if step.state === 'current'}
          <Clock class="size-4" strokeWidth={2} aria-hidden="true" />
        {:else}
          {index + 1}
        {/if}
      </span>
      <div class="min-w-0">
        <p class="text-[11px] font-semibold uppercase tracking-wide opacity-75">
          Tahap {index + 1}
        </p>
        <p class="truncate font-display text-xs font-bold sm:text-sm">{step.label}</p>
      </div>
    </li>
  {/each}
</ol>
