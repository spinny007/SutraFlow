/*
 * SutraFlow
 * Copyright (c) 2026-27 Surya Partap Singh
 * Developer: Surya Partap Singh | Website: MixAgile.com
 * File version: 2.3.5
 * License: GNU Affero General Public License v3.0 only (AGPL-3.0-only); see LICENSE.
 * A commercial licence is available for use without the AGPL terms: see COMMERCIAL-LICENSE.md.
 * SPDX-License-Identifier: AGPL-3.0-only
 */
import crypto from 'node:crypto';
import { type Lease, acquireLease, leaseTiming } from '../connection-limits.js';
import { config } from '../config.js';
import { asyncDatabase } from '../asyncdb.js';
import type { ExecCtx } from '../engine/types.js';
import { isObj, parseJsonText } from '../palettes/common.js';

/**
 * Pictures of a product (2.3.5), the same for Shopify and WooCommerce: how the list is read, how a picture that is
 * there already is known again, and the lock that lets one step at a time change the pictures of a product.
 */
export interface Picture { src: string; alt: string; /** The variation that shows this picture. */ sku: string }
/** A picture as the shop has it. */
export interface ShopPicture { id: string; alt: string; url: string }
export const MOST_PICTURES = 250;
/** How long to wait before the shop is asked again about a picture that is not clear. The tests shorten it. */
export const pictureTiming = { askMs: 1000 };

/** One address or file, a list of them (a comma inside an address, as in w_200,h_300, does not part it), or rows with src (or url or path), alt and sku. */
export function picturesOf(v: unknown): Picture[] {
  if (v === undefined || v === null || v === '') return [];
  let got: unknown = v; if (typeof v === 'string') { const s = v.trim(); if (!s) return []; got = /^[[{"]/.test(s) ? parseJsonText(s, 'Pictures') : s.split(/\n|,\s+|,(?=https?:\/\/|[a-z]:[\\/]|\/)/i); }
  const rows = (Array.isArray(got) ? got : [got]).map((x, i) => {
    const src = String(isObj(x) ? (x.src ?? x.url ?? x.path ?? x.file ?? '') : x ?? '').trim();
    if (isObj(x) && !src) throw new Error(`Pictures: row ${i + 1} has no src`);
    return { src, alt: isObj(x) ? String(x.alt ?? x.name ?? '').trim().slice(0, 512) : '', sku: isObj(x) ? String(x.sku ?? '').trim() : '' };
  }).filter(x => x.src);
  if (rows.length > MOST_PICTURES) throw new Error(`Pictures: ${rows.length} is more than ${MOST_PICTURES} for one product`);
  return rows;
}

/** Where a picture came from, short enough to be kept with the product. */
export const sourceKey = (src: string) => crypto.createHash('sha256').update(src).digest('hex').slice(0, 16);
/** The name of a picture without its folder, its ending and what a shop makes of other signs. */
export function nameOf(src: string): string {
  let s = src; try { if (/^https?:/i.test(s)) s = new URL(s).pathname; } catch { /* taken as it is */ }
  s = s.split(/[\\/]/).pop() || ''; try { s = decodeURIComponent(s); } catch { /* taken as it is */ }
  return s.replace(/\.[a-z0-9]{2,5}$/i, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '_').replace(/^_+|_+$/g, '');
}
/** What a shop adds to a name that it has already: Shopify a long number, WordPress -1 or -scaled. */
const ADDED = /_(?:[0-9a-f]{8}_[0-9a-f]{4}_[0-9a-f]{4}_[0-9a-f]{4}_[0-9a-f]{12}|\d{1,3}|scaled)$/;
export const sameName = (theirs: string, ours: string) => { const a = nameOf(theirs), b = nameOf(ours); return !!b && (a === b || a.replace(ADDED, '') === b); };
const word = (s: unknown) => String(s ?? '').trim();

/**
 * Which pictures of the list the shop has already: the place in the list, and the id there. What SutraFlow has kept
 * about earlier pictures counts first, then the same file name, and last a name the shop has added to, with the same text.
 */
export function alreadyThere(list: Picture[], has: ShopPicture[], known: Record<string, string>): Map<number, string> {
  const found = new Map<number, string>(), left = new Map(has.map(h => [h.id, h])), take = (i: number, h?: ShopPicture) => { if (h) { found.set(i, h.id); left.delete(h.id); } };
  list.forEach((p, i) => { const id = known[sourceKey(p.src)]; if (id) take(i, left.get(id)); });
  // One that is known to come from another address is not taken for this one, although the names are the same.
  const others = new Set(Object.values(known)), free = () => [...left.values()].filter(h => !others.has(h.id) && h.url);
  list.forEach((p, i) => { if (!found.has(i) && nameOf(p.src)) take(i, free().find(h => nameOf(h.url) === nameOf(p.src))); });
  list.forEach((p, i) => { if (!found.has(i)) take(i, free().find(h => sameName(h.url, p.src) && word(h.alt) === word(p.alt))); });
  return found;
}
/** What is kept with the product for the next time: only pictures that are still there. */
export function keepKnown(known: Record<string, string>, list: Picture[], ids: Map<number, string>, there: Iterable<string>): Record<string, string> {
  const now = new Set([...there, ...ids.values()]), out = Object.fromEntries(Object.entries(known).filter(([, id]) => now.has(id)));
  for (const [i, id] of ids) out[sourceKey(list[i].src)] = id;
  return out;
}
export const readKnown = (v: unknown): Record<string, string> => { try { const o = typeof v === 'string' ? JSON.parse(v) : v; return isObj(o) ? Object.fromEntries(Object.entries(o).map(([k, x]) => [k, String(x)])) : {}; } catch { return {}; } };

/** The choices of both steps. Replacing takes pictures away, so it needs a tick of its own. */
export const PICTURES_WHEN: Record<string, string> = { none: 'Leave them', missing: 'Add the missing ones', always: 'Add all again', replace: 'Replace all' };
export const replaceWanted = (mode: unknown, allowed: unknown) => { if (mode === 'replace' && allowed !== true && allowed !== 'true') throw new Error('Replacing pictures is not allowed yet: tick Allow replacing pictures. The pictures that are not in the list are removed from the product'); };

const waiting = new Map<string, Promise<void>>();
/**
 * One step at a time for the pictures of a product, also when several engines run. Another step waits; the lock ends by
 * itself when its engine is gone. Other apps and people can still change the product.
 */
export async function pictureLock<T>(c: ExecCtx, product: string, work: (signal: AbortSignal) => Promise<T>, waitMs = 600000): Promise<T> {
  const key = `pictures:${product}`, until = Date.now() + waitMs, before = waiting.get(key);
  let open!: () => void; const mine = new Promise<void>(r => { open = r; }), tail = (before || Promise.resolve()).then(() => mine); waiting.set(key, tail);
  const late = () => new Error('Another step has been changing the pictures of this product for too long. Nothing was changed; run it again later'), pause = (ms: number) => new Promise(r => setTimeout(r, ms));
  let lease: Lease | undefined;
  try {
    if (before) { let on = true; void before.then(() => { on = false; }); while (on) { c.signal?.throwIfAborted(); if (Date.now() >= until) throw late(); await Promise.race([before, pause(1000)]); } }
    const db = asyncDatabase();
    while (db.kind !== 'memory' && !lease) {
      c.signal?.throwIfAborted(); const got = await acquireLease(db, [{ id: key, limit: 1, name: 'the pictures of this product' }], config.engineId, `Pictures: ${c.node.name || c.node.id}`);
      if ('lease' in got) lease = got.lease; else if (Date.now() >= until) throw late(); else await pause(leaseTiming.retryMs);
    }
    return await work(lease?.signal ?? new AbortController().signal);
  } finally { await lease?.release(); open(); if (waiting.get(key) === tail) waiting.delete(key); }
}
