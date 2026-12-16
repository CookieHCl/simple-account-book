<script lang="ts">
  import { untrack } from 'svelte';
  import type { HTMLInputAttributes } from 'svelte/elements';
  import { formatInputValue, normalizeInput, parseInput } from './money';

  type Props = Omit<HTMLInputAttributes, 'value' | 'type'> & { value: number };
  let { value = $bindable(0), class: className = '', ...rest }: Props = $props();

  // The text the user sees. It follows `value` when that changes from outside
  // (e.g. the 남은 금액 button) but never rewrites what the user is typing.
  let text = $state(untrack(() => formatInputValue(value)));

  $effect(() => {
    const v = value;
    untrack(() => {
      if (parseInput(text) !== v) text = formatInputValue(v);
    });
  });

  function handleInput(event: Event & { currentTarget: HTMLInputElement }) {
    const el = event.currentTarget;
    const next = normalizeInput(el.value, el.selectionStart ?? el.value.length);
    text = next.text;
    if (el.value !== next.text) {
      el.value = next.text;
      el.setSelectionRange(next.caret, next.caret);
    }
    value = next.value;
  }
</script>

<input
  {...rest}
  class="money {className}"
  class:negative={value < 0}
  type="text"
  inputmode="numeric"
  autocomplete="off"
  spellcheck="false"
  enterkeyhint="done"
  value={text}
  oninput={handleInput}
  onblur={() => (text = formatInputValue(value))}
  onkeydown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
/>
