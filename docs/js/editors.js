// The one edit dialog (<dialog id="sheet">) and its form parts.
import { $, el, btn, armedDelete } from './ui.js';

const sheet = () => $('#sheet');

// The X button takes the initial focus, so no text box is focused and no keyboard pops up.
export function closeX(onClose = close) {
  const x = btn('sheet-x', '', onClose, '닫기');
  x.setAttribute('aria-label', '닫기'); x.autofocus = true;
  x.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  return x;
}
export function open(title, build) {
  const d = sheet();
  d.textContent = '';
  const form = el('form', 'ed');
  form.noValidate = true;
  form.append(el('h2', null, title));
  build(form);
  d.append(closeX(), form);
  if (!d.open) d.showModal();
  d.querySelector('.sheet-x').focus({ preventScroll: true });
  return form;
}
export const close = () => { if (sheet().open) sheet().close(); };

export function field(label, control, id) {
  const f = el('div', 'field');
  const l = el('label', null, label); if (id) l.htmlFor = id;
  f.append(l, control);
  return f;
}
export function input(id, type, value, attrs = {}) {
  const i = el('input'); i.id = id; i.type = type; if (value != null) i.value = value;
  Object.entries(attrs).forEach(([k, v]) => i.setAttribute(k, v));
  return i;
}
export function actions(form, { onDelete }) {
  const a = el('div', 'ed-actions');
  if (onDelete) { const d = btn('btn danger', '삭제'); armedDelete(d, onDelete); a.append(d); }
  a.append(el('span', 'spacer'), btn('btn', '취소', close));
  const s = el('button', 'btn primary', '저장'); s.type = 'submit';
  a.append(s);
  form.append(a);
}
