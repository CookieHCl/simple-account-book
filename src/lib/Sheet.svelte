<script lang="ts">
  import type { Snippet } from 'svelte';
  import { cubicOut } from 'svelte/easing';
  import { fade, fly } from 'svelte/transition';

  let { label, onclose, children }: { label: string; onclose: () => void; children: Snippet } = $props();

  function focusOnMount(node: HTMLElement) {
    node.focus({ preventScroll: true });
  }
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && onclose()} />

<div class="backdrop" role="presentation" onclick={onclose} transition:fade={{ duration: 180 }}></div>
<div
  class="sheet"
  role="dialog"
  aria-modal="true"
  aria-label={label}
  tabindex="-1"
  use:focusOnMount
  transition:fly={{ y: 320, duration: 240, easing: cubicOut, opacity: 1 }}
>
  <div class="handle" aria-hidden="true"></div>
  {@render children()}
</div>
