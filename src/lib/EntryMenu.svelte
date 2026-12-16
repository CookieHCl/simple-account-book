<script lang="ts">
  import Icon from './Icon.svelte';
  import { formatMoney } from './money';
  import { countItems, displayName, removeEntry, totalOf, ui, withUndo, type Location } from './store.svelte';

  let { loc }: { loc: Location } = $props();

  const entry = $derived(loc.entry);
  const total = $derived(totalOf(entry));

  function remove() {
    // Closing the sheet clears `loc`, so grab the entry first.
    const target = entry;
    const name = displayName(target);
    ui.menu = null;
    withUndo(`'${name}' ${target.type === 'folder' ? '폴더를' : '항목을'} 삭제했어요`, () => removeEntry(target.id));
  }
</script>

<div class="sheet-head">
  <div>
    <div class="sheet-title">{displayName(entry)}</div>
    <div class="sheet-sub">
      <span class:negative={total < 0}>{formatMoney(total)}원</span>
      {#if entry.type === 'folder'}· 항목 {countItems(entry.children)}개{/if}
    </div>
  </div>
</div>

<div class="actions">
  <button class="action danger" onclick={remove}>
    <Icon name="trash" />
    <span>{entry.type === 'folder' ? '폴더 삭제' : '삭제'}</span>
    {#if entry.type === 'folder' && entry.children.length > 0}
      <span class="meta">안의 항목도 함께 삭제돼요</span>
    {/if}
  </button>
</div>
