<script lang="ts">
  import EntryList from './EntryList.svelte';
  import Icon from './Icon.svelte';
  import ItemRow from './ItemRow.svelte';
  import { formatMoney } from './money';
  import { addItem, countItems, displayName, nameInputId, totalOf, ui } from './store.svelte';
  import type { Entry } from './types';

  let { entries }: { entries: Entry[] } = $props();
</script>

{#each entries as entry (entry.id)}
  {#if entry.type === 'item'}
    <ItemRow item={entry} />
  {:else}
    {@const total = totalOf(entry)}
    <div class="folder" class:open={entry.open}>
      <div class="row folder-row">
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
          class="icon-btn more"
          aria-label="{displayName(entry)} 메뉴"
          onclick={() => (ui.menu = { kind: 'entry', id: entry.id })}
        >
          <Icon name="more" />
        </button>
      </div>
      {#if entry.open}
        <div class="children">
          <EntryList entries={entry.children} />
          <button class="add-inline" onclick={() => addItem(entry.children)}>
            <Icon name="plus" size={16} /> 항목 추가
          </button>
        </div>
      {/if}
    </div>
  {/if}
{/each}
