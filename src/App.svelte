<script lang="ts">
  import { fade, fly } from 'svelte/transition';
  import AppMenu from './lib/AppMenu.svelte';
  import EntryList from './lib/EntryList.svelte';
  import Icon from './lib/Icon.svelte';
  import MoneyInput from './lib/MoneyInput.svelte';
  import Sheet from './lib/Sheet.svelte';
  import { drag } from './lib/dnd.svelte';
  import { formatMoney } from './lib/money';
  import {
    addFolder,
    addItem,
    budget,
    dismissToast,
    displayName,
    locate,
    save,
    totalOf,
    totals,
    ui,
    visibleAmounts,
  } from './lib/store.svelte';

  // Persist every change.
  $effect(() => save());

  const dragged = $derived(drag.id ? locate(drag.id)?.entry : undefined);
  const remaining = $derived(totals.remaining);
  const started = $derived(budget.salary !== 0 || budget.entries.length > 0);
  const status = $derived(
    !started ? '' : remaining > 0 ? '남음' : remaining < 0 ? '초과' : '딱 맞아요',
  );

  // All amount fields share one width: that of the widest amount on screen (at least
  // "000,000"), so they line up without taking space from the names. The width is
  // measured by rendering every amount into a hidden sizer in the fields' font, since
  // digit widths differ between phone fonts.
  const amountTexts = $derived([...new Set(['000,000', ...visibleAmounts(budget.entries).map(formatMoney)])]);
  let amountTextWidth = $state(0);

  function closeMenu() {
    ui.menuOpen = false;
  }
</script>

<div class="app">
  <header class="top">
    <h1>급여 가계부</h1>
    <button class="icon-btn" aria-label="설정 및 백업" onclick={() => (ui.menuOpen = true)}>
      <Icon name="more" size={22} />
    </button>
  </header>

  <section class="card salary">
    <label for="salary">급여</label>
    <div class="salary-field">
      <MoneyInput id="salary" placeholder="0" bind:value={budget.salary} />
      <span class="unit">원</span>
    </div>
  </section>

  <section
    class="card plan"
    aria-labelledby="plan-title"
    style:--amount-text-w={amountTextWidth ? `${amountTextWidth}px` : null}
  >
    <div class="amount-sizer" aria-hidden="true" bind:clientWidth={amountTextWidth}>
      {#each amountTexts as text (text)}<div>{text}</div>{/each}
    </div>
    <div class="plan-head">
      <h2 id="plan-title">지출</h2>
      {#if budget.entries.length > 0}
        <span class="plan-sum">합계 <strong class:negative={totals.allocated < 0}>{formatMoney(totals.allocated)}</strong>원</span>
      {/if}
    </div>

    {#if budget.entries.length === 0}
      <div class="empty">
        <p class="empty-title">아직 지출 항목이 없어요</p>
        <p>
          아래 버튼으로 항목이나 폴더를 추가하세요. 폴더 금액은 안에 든 항목의 합이에요.
          항목 옆 <span class="inline-icon"><Icon name="fill" size={14} /></span> 버튼을 누르면 남은 금액이 그
          항목에 전부 들어가요.
        </p>
        <p>
          <span class="inline-icon plain"><Icon name="grip" size={14} /></span>를 끌어서 순서를 바꾸거나, 폴더 위에
          놓아 폴더 안에 넣을 수 있어요.
        </p>
      </div>
    {:else}
      <div class="entries">
        <EntryList entries={budget.entries} />
      </div>
    {/if}

    <div class="add-row">
      <button class="add-btn" onclick={() => addItem()}><Icon name="plus" size={18} /> 항목 추가</button>
      <button class="add-btn" onclick={() => addFolder()}><Icon name="folder-plus" size={18} /> 폴더 추가</button>
    </div>
  </section>
</div>

<footer class="remain" class:positive={remaining > 0} class:negative={remaining < 0}>
  <div class="remain-inner">
    <div class="remain-text">
      <div class="remain-label">
        남은 금액
        {#if status}<span class="chip">{status}</span>{/if}
      </div>
      <div class="remain-detail">
        급여 {formatMoney(budget.salary)} − 지출 {formatMoney(totals.allocated)}
      </div>
    </div>
    <output class="remain-value" aria-live="polite">{formatMoney(remaining)}<small>원</small></output>
  </div>
</footer>

{#if dragged}
  {@const total = totalOf(dragged)}
  <div
    class="drag-ghost"
    style:top="{drag.ghost.top}px"
    style:left="{drag.ghost.left}px"
    style:width="{drag.ghost.width}px"
    aria-hidden="true"
  >
    <Icon name="grip" size={18} />
    {#if dragged.type === 'folder'}<Icon name="folder" size={18} />{/if}
    <span class="truncate">{displayName(dragged)}</span>
    <span class="ghost-amount" class:negative={total < 0}>{formatMoney(total)}</span>
  </div>
{/if}
{#if drag.intoBox}
  <div
    class="drop-into-box"
    style:top="{drag.intoBox.top}px"
    style:left="{drag.intoBox.left}px"
    style:width="{drag.intoBox.width}px"
    style:height="{drag.intoBox.height}px"
    aria-hidden="true"
  ></div>
{/if}
{#if drag.line}
  <div
    class="drop-line"
    style:top="{drag.line.top}px"
    style:left="{drag.line.left}px"
    style:width="{drag.line.width}px"
    aria-hidden="true"
  ></div>
{/if}

<div class="toast-wrap">
  {#if ui.toast}
    {#key ui.toast.key}
      {@const toast = ui.toast}
      <div class="toast" role="status" in:fly={{ y: 16, duration: 200 }} out:fade={{ duration: 150 }}>
        <span>{toast.message}</span>
        {#if toast.action}
          <button
            onclick={() => {
              toast.action?.();
              dismissToast();
            }}>{toast.actionLabel}</button
          >
        {/if}
      </div>
    {/key}
  {/if}
</div>

{#if ui.menuOpen}
  <Sheet label="설정 및 백업" onclose={closeMenu}>
    <AppMenu />
  </Sheet>
{/if}
