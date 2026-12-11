import React from "react";
/**
 * Shows only English or only Hindi for texts written as "English / हिंदी".
 * Works on the page itself, so no text in the app has to be rewritten.
 */
export type UiLang = 'en' | 'hi';

const DEVA = /[ऀ-ॿ]/;
const PAIR = /\s\/\s(?=[^]*[ऀ-ॿ])/;
const orig = new WeakMap<Node, string>();
const lastSet = new WeakMap<Node, string>();

function original(node: Text): string {
  const now = node.nodeValue || '';
  if (!orig.has(node) || lastSet.get(node) !== now) orig.set(node, now);
  return orig.get(node)!;
}

function set(node: Text, value: string) {
  if (node.nodeValue !== value) node.nodeValue = value;
  lastSet.set(node, value);
}

function textNodes(el: Element): Text[] {
  const out: Text[] = [];
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let n: Node | null;
  while ((n = w.nextNode())) out.push(n as Text);
  return out;
}

const fullText = (el: Element) => textNodes(el).map(original).join('');

function applyElement(el: Element, lang: UiLang) {
  const nodes = textNodes(el);
  const idx = nodes.findIndex((n) => PAIR.test(original(n)));
  if (idx < 0) return;
  nodes.forEach((n, i) => {
    const o = original(n);
    if (i < idx) set(n, lang === 'en' ? o : '');
    else if (i > idx) set(n, lang === 'en' && DEVA.test(o) ? '' : o);
    else {
      const m = o.match(PAIR)!;
      const cut = m.index!;
      set(n, lang === 'en' ? o.slice(0, cut) : o.slice(cut + m[0].length));
    }
  });
}

export function applyUiLanguage(root: Element, lang: UiLang) {
  const els = Array.from(root.querySelectorAll('li,p,span,label,button,summary,h1,h2,h3,a,option,b,dt,dd,th,td,div'));
  els.forEach((el) => {
    if (!PAIR.test(fullText(el))) return;
    if (Array.from(el.children).some((c) => PAIR.test(fullText(c)))) return;
    applyElement(el, lang);
  });
  root.querySelectorAll<HTMLInputElement>('input[placeholder],textarea[placeholder]').forEach((inp) => {
    const o = inp.dataset.ph ?? inp.placeholder;
    inp.dataset.ph = o;
    const m = o.match(PAIR);
    if (m) inp.placeholder = lang === 'en' ? o.slice(0, m.index) : o.slice(m.index! + m[0].length);
  });
}

/** Keeps the page in the chosen language while React updates it. Returns a stop function. */
export function watchUiLanguage(lang: UiLang): () => void {
  let queued = false;
  const run = () => {
    queued = false;
    applyUiLanguage(document.body, lang);
  };
  run();
  const obs = new MutationObserver(() => {
    if (!queued) { queued = true; requestAnimationFrame(run); }
  });
  obs.observe(document.body, { subtree: true, childList: true, characterData: true });
  return () => obs.disconnect();
}

// ---- Chosen language, shared by every screen ----
const KEY = 'mdo_ui_lang';
const EVT = 'mdo-lang';

/** The language the person picked, or '' if they haven't picked yet. */
export function chosenUiLang(): UiLang | '' {
  try { const v = localStorage.getItem(KEY); return v === 'hi' || v === 'en' ? v : ''; } catch { return ''; }
}
/** Picked language, else the phone's language. */
export function currentUiLang(): UiLang {
  return chosenUiLang() || (/^hi/i.test(navigator.language || '') ? 'hi' : 'en');
}
export function setUiLang(lang: UiLang) {
  try { localStorage.setItem(KEY, lang); } catch {}
  document.documentElement.lang = lang;
  window.dispatchEvent(new CustomEvent(EVT, { detail: lang }));
}
/** React hook: current language, updates when it changes anywhere. */
export function useUiLang(): UiLang {
  const [lang, setLang] = React.useState<UiLang>(currentUiLang);
  React.useEffect(() => {
    const on = (e: Event) => setLang((e as CustomEvent).detail);
    window.addEventListener(EVT, on);
    return () => window.removeEventListener(EVT, on);
  }, []);
  return lang;
}
/** Runs the one-language filter on the whole page for the current language. */
export function startUiLanguage() {
  let stop = watchUiLanguage(currentUiLang());
  window.addEventListener(EVT, (e) => { stop(); stop = watchUiLanguage((e as CustomEvent).detail); });
}
/** Picks the right half of "English / हिंदी" in code (for share text, canvas, alerts). */
export function tr(text: string, lang: UiLang = currentUiLang()): string {
  const m = text.match(PAIR);
  if (!m) return text;
  return lang === 'en' ? text.slice(0, m.index) : text.slice(m.index! + m[0].length);
}
