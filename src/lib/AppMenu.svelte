<script lang="ts">
  import Icon from './Icon.svelte';
  import { budget, sanitizeBudget, showToast, ui, withUndo } from './store.svelte';

  let fileInput: HTMLInputElement;

  function close() {
    ui.menuOpen = false;
  }

  async function exportBackup() {
    const date = new Date().toLocaleDateString('sv-SE'); // YYYY-MM-DD
    const name = `급여가계부-${date}.json`;
    const json = JSON.stringify({ app: 'simple-account-book', version: 1, ...budget }, null, 2);
    const file = new File([json], name, { type: 'application/json' });
    close();

    // On phones the share sheet is the natural way to save or send a file.
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        return;
      } catch (err) {
        if ((err as DOMException).name === 'AbortError') return;
      }
    }
    const url = URL.createObjectURL(file);
    const a = Object.assign(document.createElement('a'), { href: url, download: name });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function importBackup(event: Event & { currentTarget: HTMLInputElement }) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    close();
    try {
      const data = JSON.parse(await file.text());
      if (!data || typeof data !== 'object' || !Array.isArray(data.entries)) throw new Error('not a backup');
      const next = sanitizeBudget(data);
      withUndo('백업을 불러왔어요', () => {
        budget.salary = next.salary;
        budget.entries = next.entries;
      });
    } catch {
      showToast('백업 파일을 읽지 못했어요');
    }
  }

  function clearAll() {
    close();
    withUndo('모두 지웠어요', () => {
      budget.salary = 0;
      budget.entries = [];
    });
  }
</script>

<div class="sheet-head">
  <div>
    <div class="sheet-title">급여 가계부</div>
    <div class="sheet-sub">데이터는 이 기기의 브라우저에만 저장돼요</div>
  </div>
</div>

<div class="actions">
  <button class="action" onclick={exportBackup}>
    <Icon name="export" /><span>백업 파일로 내보내기</span>
  </button>
  <button class="action" onclick={() => fileInput.click()}>
    <Icon name="import" /><span>백업 파일 불러오기</span>
  </button>
  <button class="action danger" onclick={clearAll}>
    <Icon name="reset" /><span>모두 지우기</span>
  </button>
</div>

<input
  bind:this={fileInput}
  class="visually-hidden"
  type="file"
  accept="application/json,.json"
  tabindex="-1"
  aria-hidden="true"
  onchange={importBackup}
/>
