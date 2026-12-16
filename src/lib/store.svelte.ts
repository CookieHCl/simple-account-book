import { flushSync } from 'svelte';
import { moneyWidthCh } from './money';
import type { Budget, Entry, Folder, Item } from './types';

const STORAGE_KEY = 'simple-account-book/v1';

// ---------------------------------------------------------------- load / save

function sanitizeEntries(value: unknown): Entry[] {
  if (!Array.isArray(value)) return [];
  const out: Entry[] = [];
  for (const raw of value) {
    if (!raw || typeof raw !== 'object') continue;
    const r = raw as Record<string, unknown>;
    const id = typeof r.id === 'string' && r.id ? r.id : newId();
    const name = typeof r.name === 'string' ? r.name : '';
    if (r.type === 'folder') {
      out.push({ id, type: 'folder', name, open: r.open !== false, children: sanitizeEntries(r.children) });
    } else {
      const amount = Number(r.amount);
      out.push({ id, type: 'item', name, amount: Number.isFinite(amount) ? Math.trunc(amount) : 0 });
    }
  }
  return out;
}

/** Accepts anything (localStorage, an imported file) and returns a valid Budget. */
export function sanitizeBudget(value: unknown): Budget {
  const r = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
  const salary = Number(r.salary);
  return {
    salary: Number.isFinite(salary) ? Math.trunc(salary) : 0,
    entries: sanitizeEntries(r.entries),
  };
}

function load(): Budget {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return sanitizeBudget(JSON.parse(raw));
  } catch {
    // corrupted or unavailable storage: start fresh
  }
  return { salary: 0, entries: [] };
}

export const budget: Budget = $state(load());

export function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(budget));
  } catch {
    // storage full or blocked; nothing sensible to do
  }
}

// ---------------------------------------------------------------- totals

export function totalOf(entry: Entry): number {
  return entry.type === 'item' ? entry.amount : sumOf(entry.children);
}

export function sumOf(entries: Entry[]): number {
  let sum = 0;
  for (const e of entries) sum += totalOf(e);
  return sum;
}

class Totals {
  allocated = $derived(sumOf(budget.entries));
  remaining = $derived(budget.salary - this.allocated);
}

export const totals = new Totals();

export function countItems(entries: Entry[]): number {
  let n = 0;
  for (const e of entries) n += e.type === 'item' ? 1 : countItems(e.children);
  return n;
}

/** Width (in ch, see moneyWidthCh) of the widest item amount on screen, i.e. outside closed folders. */
export function widestAmount(entries: Entry[]): number {
  let w = 0;
  for (const e of entries) {
    if (e.type === 'item') w = Math.max(w, moneyWidthCh(e.amount));
    else if (e.open) w = Math.max(w, widestAmount(e.children));
  }
  return w;
}

// ---------------------------------------------------------------- UI state

export interface Toast {
  key: number;
  message: string;
  actionLabel?: string;
  action?: () => void;
}

export const ui = $state({
  /** The header's 설정 및 백업 sheet. */
  menuOpen: false,
  toast: null as Toast | null,
});

let toastTimer: ReturnType<typeof setTimeout> | undefined;
let toastKey = 0;

export function showToast(message: string, opts: { actionLabel?: string; action?: () => void; ms?: number } = {}) {
  clearTimeout(toastTimer);
  ui.toast = { key: ++toastKey, message, actionLabel: opts.actionLabel, action: opts.action };
  toastTimer = setTimeout(() => (ui.toast = null), opts.ms ?? 5000);
}

export function dismissToast() {
  clearTimeout(toastTimer);
  ui.toast = null;
}

/** Runs a change and offers a 되돌리기 (undo) toast that restores the state before it. */
export function withUndo(message: string, change: () => void) {
  const before = $state.snapshot(budget);
  change();
  showToast(message, {
    actionLabel: '되돌리기',
    action: () => {
      budget.salary = before.salary;
      budget.entries = before.entries;
    },
  });
}

// ---------------------------------------------------------------- tree helpers

export function newId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : Date.now().toString(36) + Math.random().toString(36).slice(2);
}

export interface Location {
  entry: Entry;
  list: Entry[];
  index: number;
  parent: Folder | null;
}

export function locate(id: string, list: Entry[] = budget.entries, parent: Folder | null = null): Location | null {
  for (let index = 0; index < list.length; index++) {
    const entry = list[index];
    if (entry.id === id) return { entry, list, index, parent };
    if (entry.type === 'folder') {
      const found = locate(id, entry.children, entry);
      if (found) return found;
    }
  }
  return null;
}

export function nameInputId(id: string) {
  return `name-${id}`;
}

/**
 * Renders right away and focuses the new entry's name field. Doing it inside the
 * click handler (not later) is what lets mobile browsers open the keyboard.
 */
function focusName(id: string) {
  flushSync();
  const input = document.getElementById(nameInputId(id));
  input?.focus();
  input?.scrollIntoView({ block: 'center', behavior: 'smooth' });
}

export function addItem(list: Entry[] = budget.entries) {
  const item: Item = { id: newId(), type: 'item', name: '', amount: 0 };
  list.push(item);
  focusName(item.id);
}

export function addFolder(list: Entry[] = budget.entries) {
  const folder: Folder = { id: newId(), type: 'folder', name: '', open: true, children: [] };
  list.push(folder);
  focusName(folder.id);
}

export function removeEntry(id: string) {
  const loc = locate(id);
  if (loc) loc.list.splice(loc.index, 1);
}

/** Deletes right away; the toast offers 되돌리기. */
export function deleteEntry(entry: Entry) {
  const what = entry.type === 'folder' ? '폴더를' : '항목을';
  withUndo(`'${displayName(entry)}' ${what} 삭제했어요`, () => removeEntry(entry.id));
}

export function moveBy(id: string, delta: -1 | 1) {
  const loc = locate(id);
  if (!loc) return;
  const to = loc.index + delta;
  if (to < 0 || to >= loc.list.length) return;
  const [entry] = loc.list.splice(loc.index, 1);
  loc.list.splice(to, 0, entry);
}

/**
 * Moves an entry so it ends up at `index` of a folder's children (or of the top
 * level when ownerId is null). `index` counts positions as they are before the move.
 */
export function moveEntry(id: string, ownerId: string | null, index: number) {
  const loc = locate(id);
  if (!loc) return;
  let target: Entry[] = budget.entries;
  if (ownerId) {
    // never into itself or anything inside it
    if (loc.entry.type === 'folder' && (ownerId === id || locate(ownerId, loc.entry.children))) return;
    const owner = locate(ownerId);
    if (!owner || owner.entry.type !== 'folder') return;
    target = owner.entry.children;
  }
  const sameList = (loc.parent?.id ?? null) === ownerId;
  let to = index;
  if (sameList && loc.index < index) to--;
  if (sameList && to === loc.index) return;
  const [entry] = loc.list.splice(loc.index, 1);
  target.splice(to, 0, entry);
}

export function displayName(entry: Entry): string {
  return entry.name.trim() || (entry.type === 'folder' ? '이름 없는 폴더' : '이름 없는 항목');
}
