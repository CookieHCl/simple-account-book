/**
 * Drag to reorder, with pointer events so touch and mouse behave the same.
 *
 * Rows carry data attributes the hit-testing reads:
 *   data-block="<id>"     the whole entry (a folder's block includes its children)
 *   data-head="<id>"      the entry's own row (for a folder, its header)
 *   data-list-end="<id>"  the "+ 항목 추가" button closing an open folder's children
 *
 * While dragging, every gap where the entry could land becomes a "slot"; the one
 * nearest the pointer wins. Holding over the middle of a folder header drops the
 * entry into that folder instead.
 */
import { flushSync } from 'svelte';
import { budget, moveBy, moveEntry } from './store.svelte';
import type { Entry, Folder } from './types';

interface Drop {
  ownerId: string | null;
  index: number;
}

interface Slot extends Drop {
  y: number;
  left: number;
}

export const drag = $state({
  /** The entry being dragged, once the pointer has moved past the threshold. */
  id: null as string | null,
  ghost: { top: 0, left: 0, width: 0 },
  line: null as { top: number; left: number; width: number } | null,
  /** Folder that will receive the entry (pointer over its header), and where to outline it. */
  intoId: null as string | null,
  intoBox: null as { top: number; left: number; width: number; height: number } | null,
});

const START_DISTANCE = 6;
const EDGE = 72; // px from the top / the footer where auto-scroll kicks in
const MAX_SCROLL = 18; // px per frame

interface Session {
  id: string;
  pointerId: number;
  handle: HTMLElement;
  startX: number;
  startY: number;
  y: number;
  grabOffset: number;
  rowLeft: number;
  rowWidth: number;
  started: boolean;
  drop: Drop | null;
  frame: number;
}

let session: Session | null = null;

const q = (attr: string, id: string) => document.querySelector<HTMLElement>(`[${attr}="${id}"]`);

export function startDrag(event: PointerEvent, id: string) {
  if (session || (event.pointerType === 'mouse' && event.button !== 0)) return;
  const handle = event.currentTarget as HTMLElement;
  const row = q('data-head', id);
  if (!row) return;
  event.preventDefault();
  try {
    handle.setPointerCapture(event.pointerId);
  } catch {
    // capture is a nicety; window listeners still see the moves
  }
  const rect = row.getBoundingClientRect();
  session = {
    id,
    pointerId: event.pointerId,
    handle,
    startX: event.clientX,
    startY: event.clientY,
    y: event.clientY,
    grabOffset: event.clientY - rect.top,
    rowLeft: rect.left,
    rowWidth: rect.width,
    started: false,
    drop: null,
    frame: 0,
  };
  window.addEventListener('pointermove', onMove, { passive: false });
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onCancel);
  window.addEventListener('keydown', onKeyDown);
}

function begin(s: Session) {
  s.started = true;
  (document.activeElement as HTMLElement | null)?.blur?.();
  document.documentElement.classList.add('is-dragging');
  drag.id = s.id;
  drag.ghost = { top: s.y - s.grabOffset, left: s.rowLeft, width: s.rowWidth };
  navigator.vibrate?.(8);
  s.frame = requestAnimationFrame(autoScroll);
}

function onMove(event: PointerEvent) {
  const s = session;
  if (!s || event.pointerId !== s.pointerId) return;
  s.y = event.clientY;
  if (!s.started) {
    if (Math.hypot(event.clientX - s.startX, event.clientY - s.startY) < START_DISTANCE) return;
    begin(s);
  }
  event.preventDefault();
  update(s);
}

function update(s: Session) {
  drag.ghost.top = s.y - s.grabOffset;
  const folder = folderUnder(budget.entries, s.id, s.y);
  if (folder) {
    s.drop = { ownerId: folder.id, index: folder.children.length };
    const r = q('data-head', folder.id)!.getBoundingClientRect();
    drag.intoId = folder.id;
    drag.intoBox = { top: r.top - 2, left: r.left - 6, width: r.width + 12, height: r.height + 4 };
    drag.line = null;
    return;
  }
  drag.intoId = null;
  drag.intoBox = null;
  const slots: Slot[] = [];
  collectSlots(budget.entries, null, s.id, slots);
  let best: Slot | null = null;
  for (const slot of slots) {
    if (!best || Math.abs(slot.y - s.y) < Math.abs(best.y - s.y)) best = slot;
  }
  if (!best) {
    s.drop = null;
    drag.line = null;
    return;
  }
  s.drop = { ownerId: best.ownerId, index: best.index };
  const right = document.querySelector('.entries')?.getBoundingClientRect().right ?? best.left;
  drag.line = { top: best.y, left: best.left, width: Math.max(0, right - best.left) };
}

/** The folder whose header the pointer is over (middle band), never the dragged one or inside it. */
function folderUnder(list: Entry[], dragId: string, y: number): Folder | null {
  for (const entry of list) {
    if (entry.type !== 'folder' || entry.id === dragId) continue;
    const r = q('data-head', entry.id)?.getBoundingClientRect();
    if (r && y > r.top + r.height * 0.28 && y < r.bottom - r.height * 0.28) return entry;
    if (entry.open) {
      const inner = folderUnder(entry.children, dragId, y);
      if (inner) return inner;
    }
  }
  return null;
}

function collectSlots(list: Entry[], ownerId: string | null, dragId: string, out: Slot[]) {
  let last: DOMRect | null = null;
  list.forEach((entry, index) => {
    const block = q('data-block', entry.id)?.getBoundingClientRect();
    if (!block) return;
    out.push({ ownerId, index, y: block.top, left: block.left });
    if (entry.type === 'folder' && entry.open && entry.id !== dragId) {
      if (entry.children.length > 0) {
        collectSlots(entry.children, entry.id, dragId, out);
      } else {
        const end = q('data-list-end', entry.id)?.getBoundingClientRect();
        if (end) out.push({ ownerId: entry.id, index: 0, y: end.top, left: end.left });
      }
    }
    last = block;
  });
  if (last) {
    const { bottom, left } = last as DOMRect;
    out.push({ ownerId, index: list.length, y: bottom, left });
  }
}

function autoScroll() {
  const s = session;
  if (!s?.started) return;
  const footerTop = document.querySelector('.remain')?.getBoundingClientRect().top ?? window.innerHeight;
  let dy = 0;
  if (s.y < EDGE) dy = -Math.min(MAX_SCROLL, Math.ceil((EDGE - s.y) / 4));
  else if (s.y > footerTop - EDGE) dy = Math.min(MAX_SCROLL, Math.ceil((s.y - (footerTop - EDGE)) / 4));
  if (dy !== 0) {
    const before = window.scrollY;
    window.scrollBy(0, dy);
    if (window.scrollY !== before) update(s);
  }
  s.frame = requestAnimationFrame(autoScroll);
}

function finish(commit: boolean) {
  const s = session;
  if (!s) return;
  session = null;
  cancelAnimationFrame(s.frame);
  window.removeEventListener('pointermove', onMove);
  window.removeEventListener('pointerup', onUp);
  window.removeEventListener('pointercancel', onCancel);
  window.removeEventListener('keydown', onKeyDown);
  try {
    s.handle.releasePointerCapture(s.pointerId);
  } catch {
    // already released
  }
  document.documentElement.classList.remove('is-dragging');
  if (commit && s.started && s.drop) moveEntry(s.id, s.drop.ownerId, s.drop.index);
  drag.id = null;
  drag.line = null;
  drag.intoId = null;
  drag.intoBox = null;
}

function onUp(event: PointerEvent) {
  if (session && event.pointerId === session.pointerId) finish(true);
}

function onCancel(event: PointerEvent) {
  if (session && event.pointerId === session.pointerId) finish(false);
}

function onKeyDown(event: KeyboardEvent) {
  if (event.key === 'Escape') finish(false);
}

/** Keyboard reordering on a focused handle: ↑ / ↓ move within the same list. */
export function handleKeydown(event: KeyboardEvent, id: string) {
  if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
  event.preventDefault();
  moveBy(id, event.key === 'ArrowUp' ? -1 : 1);
  flushSync();
  q('data-head', id)?.querySelector<HTMLElement>('.handle')?.focus();
}
