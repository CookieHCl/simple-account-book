import { flushSync } from 'svelte';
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

// ---------------------------------------------------------------- UI state

export type Menu = { kind: 'entry'; id: string } | { kind: 'app' } | null;

export interface Toast {
  key: number;
  message: string;
  actionLabel?: string;
  action?: () => void;
}

export const ui = $state({
  menu: null as Menu,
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

export function moveBy(id: string, delta: -1 | 1) {
  const loc = locate(id);
  if (!loc) return;
  const to = loc.index + delta;
  if (to < 0 || to >= loc.list.length) return;
  const [entry] = loc.list.splice(loc.index, 1);
  loc.list.splice(to, 0, entry);
}

/** Moves an entry to the end of a folder (or of the top level when folderId is null). */
export function moveInto(id: string, folderId: string | null) {
  const loc = locate(id);
  if (!loc) return;
  let target: Entry[] = budget.entries;
  if (folderId) {
    const dest = locate(folderId);
    if (!dest || dest.entry.type !== 'folder') return;
    target = dest.entry.children;
    dest.entry.open = true;
  }
  const [entry] = loc.list.splice(loc.index, 1);
  target.push(entry);
}

export interface FolderOption {
  folder: Folder;
  depth: number;
}

/** Every folder an entry could be moved into: not itself and not inside itself. */
export function folderOptions(excludeId: string, list: Entry[] = budget.entries, depth = 0): FolderOption[] {
  const out: FolderOption[] = [];
  for (const e of list) {
    if (e.type !== 'folder' || e.id === excludeId) continue;
    out.push({ folder: e, depth });
    out.push(...folderOptions(excludeId, e.children, depth + 1));
  }
  return out;
}

export function displayName(entry: Entry): string {
  return entry.name.trim() || (entry.type === 'folder' ? '이름 없는 폴더' : '이름 없는 항목');
}

export function exampleBudget(): Budget {
  const item = (name: string, amount: number): Item => ({ id: newId(), type: 'item', name, amount });
  const folder = (name: string, children: Entry[]): Folder => ({ id: newId(), type: 'folder', name, open: true, children });
  return {
    salary: 4_000_000,
    entries: [
      folder('필수 자동이체', [item('주택청약', 300_000), item('가족통장', 200_000)]),
      folder('필수 생활비', [item('교통비', 500_000), item('병원비', 300_000), item('헌금', 200_000)]),
    ],
  };
}
