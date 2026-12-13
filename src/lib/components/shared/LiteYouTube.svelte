<script lang="ts">
  import { Play } from '@lucide/svelte';
  import { extractYouTubeVideoId } from '#lib/utils/slug';

  interface Props {
    url: string | null | undefined;
    title: string;
    thumbnailUrl?: string | null;
  }

  let { url, title, thumbnailUrl = null }: Props = $props();

  let playing = $state(false);
  let posterErrored = $state(false);

  const videoId = $derived(extractYouTubeVideoId(url));
  const posterSrc = $derived(
    !posterErrored && thumbnailUrl
      ? thumbnailUrl
      : !posterErrored && videoId
        ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`
        : null
  );
  const embedSrc = $derived(
    videoId ? `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0` : null
  );
</script>

<div class="relative aspect-video w-full overflow-hidden bg-[#022c22]">
  {#if playing && embedSrc}
    <iframe
      src={embedSrc}
      {title}
      width="640"
      height="360"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
      allowfullscreen
      class="h-full w-full border-0"
    ></iframe>
  {:else if videoId}
    <button
      type="button"
      onclick={() => {
        playing = true;
      }}
      aria-label={`Putar video ${title}`}
      class="group relative block h-full w-full text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent"
    >
      {#if posterSrc}
        <img
          src={posterSrc}
          alt={title}
          width="640"
          height="360"
          loading="lazy"
          decoding="async"
          onerror={() => {
            posterErrored = true;
          }}
          class="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
      {/if}
      <div
        class="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#022c22]/45 transition-colors duration-200 group-hover:bg-[#022c22]/30"
      >
        <span
          class="flex size-14 items-center justify-center rounded-full bg-accent text-accent-foreground shadow-md transition-transform duration-200 ease-out group-hover:scale-105"
        >
          <Play class="ml-0.5 size-6 fill-current" strokeWidth={1.75} aria-hidden="true" />
        </span>
        <span class="rounded-md bg-[#022c22]/75 px-2.5 py-1 text-[11px] font-semibold text-white">
          Putar Video
        </span>
      </div>
    </button>
  {/if}
</div>
