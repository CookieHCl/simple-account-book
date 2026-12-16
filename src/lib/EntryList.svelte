<script lang="ts">
  import DragHandle from './DragHandle.svelte';
  import EntryList from './EntryList.svelte';
  import Icon from './Icon.svelte';
  import ItemRow from './ItemRow.svelte';
  import { drag } from './dnd.svelte';
  import { formatMoney } from './money';
  import { addItem, countItems, deleteEntry, displayName, nameInputId, totalOf } from './store.svelte';
  import type { Entry } from './types';

  let { entries }: { entries: Entry[] } = $props();
</script>

{#each entries as entry (entry.id)}
  {#if entry.type === 'item'}
    <ItemRow item={entry} />
  {:else}
    {@const total = totalOf(entry)}
    <div class="folder" class:open={entry.open} class:dragging={drag.id === entry.id} data-block={entry.id}>
      <div class="row folder-row" class:drop-into={drag.intoId === entry.id} data-head={entry.id}>
        <DragHandle id={entry.id} label={displayName(entry)} />
        <button
          class="icon-btn chevron"
          aria-expanded={entry.open}
          aria-label="{displayName(entry)} {entry.open ? '접기' : '펼치기'}"
          onclick={() => (entry.open = !entry.open)}
        >
          <Icon name="chevron" size={18} />
        </button>
        <input
          id={nameInputId(entry.id)}
          class="name"
          type="text"
          placeholder="폴더 이름"
          enterkeyhint="done"
          autocomplete="off"
          bind:value={entry.name}
          onkeydown={(e) => e.key === 'Enter' && !e.isComposing && e.currentTarget.blur()}
        />
        {#if !entry.open && entry.children.length > 0}
          <span class="count">{countItems(entry.children)}개</span>
        {/if}
        <span class="folder-sum" class:negative={total < 0}>{formatMoney(total)}</span>
        <span class="spacer" aria-hidden="true"></span>
        <button
          class="icon-btn delete"
          title="폴더 삭제"
          aria-label="{displayName(entry)} 폴더 삭제 (안의 항목 포함)"
          onclick={() => deleteEntry(entry)}
        >
          <Icon name="trash" size={18} />
        </button>
      </div>
      {#if entry.open}
        <div class="children">
          <EntryList entries={entry.children} />
          <button class="add-inline" data-list-end={entry.id} onclick={() => addItem(entry.children)}>
            <Icon name="plus" size={16} /> 항목 추가
          </button>
        </div>
      {/if}
    </div>
  {/if}
{/each}
