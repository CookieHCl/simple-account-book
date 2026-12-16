<script lang="ts">
  import DragHandle from './DragHandle.svelte';
  import Icon from './Icon.svelte';
  import MoneyInput from './MoneyInput.svelte';
  import { drag } from './dnd.svelte';
  import { formatDelta, formatMoney } from './money';
  import { displayName, nameInputId, totals, ui, withUndo } from './store.svelte';
  import type { Item } from './types';

  let { item }: { item: Item } = $props();

  const remaining = $derived(totals.remaining);
  const fillLabel = $derived(
    remaining > 0
      ? `남은 금액 ${formatMoney(remaining)}원 넣기`
      : remaining < 0
        ? `초과된 ${formatMoney(-remaining)}원 빼기`
        : '남은 금액 없음',
  );

  function fill() {
    const delta = totals.remaining;
    if (delta === 0) return;
    withUndo(`${displayName(item)}에 ${formatDelta(delta)}원 반영했어요`, () => {
      item.amount += delta;
    });
  }
</script>

<div class="row item-row" data-block={item.id} data-head={item.id} class:dragging={drag.id === item.id}>
  <DragHandle id={item.id} label={displayName(item)} />
  <input
    id={nameInputId(item.id)}
    class="name"
    type="text"
    placeholder="항목 이름"
    enterkeyhint="next"
    autocomplete="off"
    bind:value={item.name}
    onkeydown={(e) => {
      if (e.key === 'Enter' && !e.isComposing) {
        e.preventDefault();
        (e.currentTarget.nextElementSibling as HTMLElement | null)?.focus();
      }
    }}
  />
  <MoneyInput class="amount" placeholder="0" aria-label="{displayName(item)} 금액" bind:value={item.amount} />
  <button
    class="icon-btn fill"
    class:minus={remaining < 0}
    disabled={remaining === 0}
    title={fillLabel}
    aria-label="{displayName(item)}에 {fillLabel}"
    onclick={fill}
  >
    <Icon name="fill" />
  </button>
  <button
    class="icon-btn more"
    aria-label="{displayName(item)} 메뉴"
    onclick={() => (ui.menu = { kind: 'entry', id: item.id })}
  >
    <Icon name="more" />
  </button>
</div>
