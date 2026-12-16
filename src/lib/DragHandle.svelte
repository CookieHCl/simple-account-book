<script lang="ts">
  import Icon from './Icon.svelte';
  import { handleKeydown, startDrag } from './dnd.svelte';

  let { id, label }: { id: string; label: string } = $props();
</script>

<button
  class="handle"
  type="button"
  aria-label="{label} 순서 바꾸기: 끌어서 옮기거나 위·아래 화살표 키"
  onpointerdown={(e) => startDrag(e, id)}
  onkeydown={(e) => handleKeydown(e, id)}
  oncontextmenu={(e) => e.preventDefault()}
>
  <Icon name="grip" size={18} />
</button>
