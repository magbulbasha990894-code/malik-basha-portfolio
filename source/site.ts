const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const root = document.documentElement, site = $('site'), cases = $('cases'), base = 'Shaik Malik Basha';
/* the site and its six case pages, by the part of the address after # */
export function startPages(changed: () => void) {
  function route(first: boolean) {
    const id = location.hash.slice(1), el = id ? $(id) : null, isCase = !!el && el.parentNode === cases, was = site.hidden;
    for (const k of [...cases.children] as HTMLElement[]) k.hidden = k !== el;
    cases.hidden = !isCase; site.hidden = isCase; document.title = isCase ? `${el!.dataset.title} | ${base}` : base; changed();
    root.style.scrollBehavior = 'auto';
    if (isCase) { window.scrollTo(0, 0); if (!first) el!.querySelector('h1')?.focus({ preventScroll: true }); } else if ((was || first) && el) el.scrollIntoView();
    root.style.scrollBehavior = '';
  }
  addEventListener('hashchange', () => route(false)); route(true);
}
$('copy-email').addEventListener('click', () => {
  const note = $('copy-note'), a = $('email');
  const hand = () => { const r = document.createRange(), s = getSelection(); r.selectNodeContents(a); s?.removeAllRanges(); s?.addRange(r); note.textContent = 'The address is selected. Copy it from there.'; };
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(a.textContent ?? '').then(() => { note.textContent = 'Address copied.'; }, hand); else hand();
});
/* the labelling exercise */
type Item = [q: string, a: string, answer: 0 | 1 | 2, why: string];
const ITEMS: Item[] = [
  ['How much do 12 bags of 50 kg weigh?', 'Together they weigh <b>500 kg</b>.', 1, '12 times 50 is 600 kg.'],
  ['How much is 18% tax on ₹500?', 'The tax is <b>₹90</b>.', 0, '18% of 500 is 90.'],
  ['Which date is the invoice due?', 'Invoices are an <b>important part</b> of every business.', 2, 'It’s true, but it gives no date.'],
  ['A price falls from ₹80 to ₹60. What is the fall in percent?', 'The price fell by <b>33%</b>.', 1, 'The fall is 20 out of 80, so 25%. The answer divided by the new price.'],
];
let at = 0, right = 0; const picks = [...$('picks').children] as HTMLButtonElement[], desk = document.querySelector<HTMLElement>('.desk')!, next = $('job-next');
function show() {
  const p = ITEMS[at]; desk.classList.remove('off'); $('job-count').textContent = `Answer ${at + 1} of ${ITEMS.length}`; $('job-q').textContent = p[0]; $('job-a').innerHTML = p[1]; $('job-say').textContent = ''; next.hidden = true;
  for (const b of picks) { b.disabled = false; b.className = ''; }
}
for (const b of picks) b.addEventListener('click', () => {
  const p = ITEMS[at], ok = Number(b.dataset.k) === p[2], last = at === ITEMS.length - 1; if (ok) right++; desk.classList.toggle('off', p[2] > 0);
  for (const q of picks) { q.disabled = true; if (Number(q.dataset.k) === p[2]) q.className = 'yes'; else if (q === b) q.className = 'no'; }
  $('job-say').textContent = (ok ? 'Yes. ' : 'Not quite. ') + p[3] + (last ? ` You labelled ${right} of ${ITEMS.length} correctly.` : '');
  next.textContent = last ? 'Start again' : 'Next answer'; next.hidden = false; next.focus({ preventScroll: true });
});
next.addEventListener('click', () => { at = (at + 1) % ITEMS.length; if (!at) right = 0; show(); picks[0].focus({ preventScroll: true }); });
