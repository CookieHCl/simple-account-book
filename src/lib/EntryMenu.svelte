<script lang="ts">
  import Icon from './Icon.svelte';
  import { formatMoney } from './money';
  import {
    addFolder,
    addItem,
    countItems,
    displayName,
    folderOptions,
    moveBy,
    moveInto,
    removeEntry,
    totalOf,
    ui,
    withUndo,
    type Location,
  } from './store.svelte';

  let { loc }: { loc: Location } = $props();

  let view = $state<'main' | 'move'>('main');

  const entry = $derived(loc.entry);
  const isFolder = $derived(entry.type === 'folder');
  const total = $derived(totalOf(entry));
  const destinations = $derived(view === 'move' ? folderOptions(entry.id) : []);

  // Closing the sheet clears `loc`, so every action grabs the entry first.
  function close() {
    ui.menu = null;
  }

  function remove() {
    const target = entry;
    const name = displayName(target);
    close();
    withUndo(`'${name}' ${target.type === 'folder' ? '폴더를' : '항목을'} 삭제했어요`, () => removeEntry(target.id));
  }

  function moveTo(folderId: string | null) {
    const target = entry;
    close();
    moveInto(target.id, folderId);
  }

  function addInside(add: typeof addItem) {
    const folder = entry;
    if (folder.type !== 'folder') return;
    close();
    folder.open = true;
    add(folder.children);
  }
</script>

<div class="sheet-head">
  {#if view === 'move'}
    <button class="icon-btn back" aria-label="뒤로" onclick={() => (view = 'main')}>
      <Icon name="back" />
    </button>
    <div>
      <div class="sheet-title">어디로 옮길까요?</div>
      <div class="sheet-sub">{displayName(entry)}</div>
    </div>
  {:else}
    <div>
      <div class="sheet-title">{displayName(entry)}</div>
      <div class="sheet-sub">
        <span class:negative={total < 0}>{formatMoney(total)}원</span>
        {#if entry.type === 'folder'}· 항목 {countItems(entry.children)}개{/if}
      </div>
    </div>
  {/if}
</div>

{#if view === 'move'}
  <div class="actions">
    <button class="action" disabled={loc.parent === null} onclick={() => moveTo(null)}>
      <Icon name="item" />
      <span>폴더 밖 (맨 바깥)</span>
      {#if loc.parent === null}<span class="meta">현재 위치</span>{/if}
    </button>
    {#each destinations as { folder, depth } (folder.id)}
      <button
        class="action"
        style:padding-left="{10 + depth * 18}px"
        disabled={folder === loc.parent}
        onclick={() => moveTo(folder.id)}
      >
        <Icon name="folder" />
        <span class="truncate">{displayName(folder)}</span>
        {#if folder === loc.parent}<span class="meta">현재 위치</span>{/if}
      </button>
    {/each}
  </div>
{:else}
  <div class="actions">
    {#if isFolder}
      <button class="action" onclick={() => addInside(addItem)}>
        <Icon name="plus" /><span>이 폴더에 항목 추가</span>
      </button>
      <button class="action" onclick={() => addInside(addFolder)}>
        <Icon name="folder-plus" /><span>이 폴더 안에 폴더 추가</span>
      </button>
    {/if}
    <button class="action" disabled={loc.index === 0} onclick={() => moveBy(entry.id, -1)}>
      <Icon name="up" /><span>위로 올리기</span>
    </button>
    <button class="action" disabled={loc.index === loc.list.length - 1} onclick={() => moveBy(entry.id, 1)}>
      <Icon name="down" /><span>아래로 내리기</span>
    </button>
    <button class="action" onclick={() => (view = 'move')}>
      <Icon name="folder-move" /><span>다른 폴더로 옮기기</span>
    </button>
    {#if entry.type === 'item'}
      {@const item = entry}
      <button class="action" disabled={item.amount === 0} onclick={() => (item.amount = -item.amount)}>
        <Icon name="sign" /><span>부호 바꾸기 (+/−)</span>
      </button>
    {/if}
    <button class="action danger" onclick={remove}>
      <Icon name="trash" />
      <span>{isFolder ? '폴더 삭제' : '삭제'}</span>
      {#if entry.type === 'folder' && entry.children.length > 0}
        <span class="meta">안의 항목도 함께 삭제돼요</span>
      {/if}
    </button>
  </div>
{/if}
