<script lang="ts">
  import { Dialog } from 'bits-ui';
  import { X } from '@lucide/svelte';
  import { Button } from '#lib/components/ui/button';

  interface Props {
    open?: boolean;
    title: string;
    description: string;
    confirmLabel?: string;
    cancelLabel?: string;
    variant?: 'default' | 'destructive';
    onConfirm?: () => void;
    onCancel?: () => void;
  }

  let {
    open = $bindable(false),
    title,
    description,
    confirmLabel = 'Lanjutkan',
    cancelLabel = 'Batal',
    variant = 'default',
    onConfirm = undefined,
    onCancel = undefined
  }: Props = $props();

  function handleConfirm() {
    onConfirm?.();
    open = false;
  }

  function handleCancel() {
    onCancel?.();
    open = false;
  }
</script>

<Dialog.Root bind:open>
  <Dialog.Portal>
    <Dialog.Overlay
      class="fixed inset-0 z-50 bg-[#022c22]/60 backdrop-blur-[2px] transition-opacity"
    />
    <Dialog.Content
      class="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-border bg-card p-6 text-card-foreground shadow-xl focus-visible:outline-none"
    >
      <div class="flex items-start justify-between gap-4">
        <Dialog.Title class="font-display text-lg font-bold text-foreground">
          {title}
        </Dialog.Title>
        <Dialog.Close
          aria-label="Tutup dialog"
          class="inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <X class="size-4" strokeWidth={1.75} aria-hidden="true" />
        </Dialog.Close>
      </div>

      <Dialog.Description class="mt-2 text-sm leading-relaxed text-muted-foreground">
        {description}
      </Dialog.Description>

      <div class="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" onclick={handleCancel}>
          {cancelLabel}
        </Button>
        <Button
          type="button"
          variant={variant === 'destructive' ? 'destructive' : 'default'}
          onclick={handleConfirm}
        >
          {confirmLabel}
        </Button>
      </div>
    </Dialog.Content>
  </Dialog.Portal>
</Dialog.Root>
