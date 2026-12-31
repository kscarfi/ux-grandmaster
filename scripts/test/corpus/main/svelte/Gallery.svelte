<script>
  let { photos = [], onpick, ...rest } = $props();
  let selected = $state(null);
  let volume = $state(0);
</script>

<svelte:window onkeydown={(e) => e.key === "Escape" && (selected = null)} />

<div class="grid" {...rest}>
  {#each photos as photo, index}
    <figure>
      <img src={photo.thumb} alt="{photo.title} by {photo.author}" loading="lazy" />
      <figcaption onclick={() => onpick?.(photo)}>{photo.title}</figcaption>
      <span class="like" onclick={() => (photo.liked = !photo.liked)}>{photo.liked ? "♥" : "♡"}</span>
      <button onclick={() => (selected = photo)}>View {photo.title}</button>
    </figure>
  {:else}
    <p>Photos you add will show up here.</p>
  {/each}
</div>

{#if selected}
  <div class="lightbox" role="dialog" aria-modal="true" onclick={() => (selected = null)}>
    <img {...selected.image} />
    <button class="close" onclick={() => (selected = null)}>
      <svg viewBox="0 0 24 24" width="20"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" /></svg>
    </button>
    <video src={selected.video} autoplay muted={volume === 0}></video>
  </div>
{/if}
