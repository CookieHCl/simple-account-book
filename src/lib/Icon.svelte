<script lang="ts" module>
  const PATHS = {
    chevron: 'M9 6l6 6-6 6',
    fill: 'M12 4v10M7.5 9.5 12 14l4.5-4.5M5 19h14',
    plus: 'M12 5v14M5 12h14',
    folder: 'M3 7.5A2.5 2.5 0 0 1 5.5 5H9l2 2h7.5A2.5 2.5 0 0 1 21 9.5v8a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z',
    'folder-plus':
      'M3 7.5A2.5 2.5 0 0 1 5.5 5H9l2 2h7.5A2.5 2.5 0 0 1 21 9.5v8a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5zM12 10.5v6M9 13.5h6',
    trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3',
    export: 'M12 15V3M7 8l5-5 5 5M5 14v4.5A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V14',
    import: 'M12 3v12M7 10l5 5 5-5M5 14v4.5A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V14',
    reset: 'M3.5 12a8.5 8.5 0 1 0 2.6-6.1M3.5 4v5h5',
  } as const;

  export type IconName = keyof typeof PATHS | 'more' | 'grip';
</script>

<script lang="ts">
  let { name, size = 20 }: { name: IconName; size?: number } = $props();
</script>

<svg
  class="icon"
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
>
  {#if name === 'more'}
    <circle cx="5.5" cy="12" r="1.6" fill="currentColor" stroke="none" />
    <circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none" />
    <circle cx="18.5" cy="12" r="1.6" fill="currentColor" stroke="none" />
  {:else if name === 'grip'}
    {#each [6, 12, 18] as cy (cy)}
      <circle cx="9" {cy} r="1.5" fill="currentColor" stroke="none" />
      <circle cx="15" {cy} r="1.5" fill="currentColor" stroke="none" />
    {/each}
  {:else}
    <path d={PATHS[name]} />
  {/if}
</svg>
