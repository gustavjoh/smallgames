// Sparade plattor i webbläsaren (localStorage). Pärlor lagras som en kort
// sträng: ett tecken per pinne, "." för tom pinne.
import { PALETTE } from "./pixel.js";

const KEY = "smallgames-parlplattor";
const CODE = "0123456789abcdefghijklmnopqrstuvwxyz";
const INDEX = Object.fromEntries(PALETTE.map((c, i) => [c.id, i]));

export const encode = (cells) => (cells ? cells.map((c) => (c ? CODE[INDEX[c]] : ".")).join("") : null);
export const decode = (text) => (text == null ? null : [...text].map((ch) => (ch === "." ? null : PALETTE[CODE.indexOf(ch)]?.id || null)));

export function loadPlates() {
  try { const list = JSON.parse(localStorage.getItem(KEY) || "[]"); return Array.isArray(list) ? list : []; } catch (e) { return []; }
}
function saveAll(list) {
  try { localStorage.setItem(KEY, JSON.stringify(list)); return true; } catch (e) { return false; }
}
export function putPlate(record) {
  const list = loadPlates().filter((r) => r.id !== record.id);
  list.unshift({ ...record, updated: Date.now() });
  return saveAll(list);
}
export function removePlate(id) { saveAll(loadPlates().filter((r) => r.id !== id)); }
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
