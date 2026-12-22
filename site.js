// Jumps within a page glide, but only after it has loaded: see html.ready in site.css.
addEventListener('load', () => requestAnimationFrame(() => document.documentElement.classList.add('ready')));

// Home page: whichever section sits a third of the way down the screen is the one
// in focus. Its name in the row along the top is marked and the other sections fade back.
const links = [...document.querySelectorAll('.top a:not(.mark)')];
const sections = [...document.querySelectorAll('.home section')];
const io = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  links.forEach(a => a.classList.toggle('on', a.hash === '#' + e.target.id));
  sections.forEach(s => s.classList.toggle('now', s === e.target));
}), { rootMargin: '-35% 0px -64% 0px' });
sections.forEach(s => io.observe(s));

// Photos page: a photo leans toward the pointer (see .ph:hover in site.css), and a click
// grows it out of its place to fill the screen. Arrow keys step, click or Esc closes.
// shortcut: no swipe between photos on phones, add touch handling if asked for.
const view = document.querySelector('.view');
if (view) {
  const shots = [...document.querySelectorAll('.ph')], big = view.querySelector('img');
  let at = 0;
  document.querySelector('.wall').addEventListener('pointermove', e => {
    const a = e.target.closest('.ph');
    if (!a) return;
    const r = a.getBoundingClientRect();
    a.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 2 - 1).toFixed(2));
    a.style.setProperty('--my', ((e.clientY - r.top) / r.height * 2 - 1).toFixed(2));
  });

  // Animate the change where the browser can and motion is wanted; otherwise just make it.
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const morph = fn => !calm && document.startViewTransition ? document.startViewTransition(fn).finished : Promise.resolve(fn());
  const thumb = () => shots[at].querySelector('img');
  const show = i => {                 // the small picture first (already loaded), the full one when it arrives
    at = (i + shots.length) % shots.length;
    const a = shots[at], t = thumb();
    big.style.setProperty('--r', a.style.getPropertyValue('--r'));
    big.src = t.currentSrc; big.alt = t.alt;
    const full = new Image();
    full.onload = () => { if (shots[at] === a && view.open) big.src = a.href; };
    full.src = a.href;
  };
  const open = i => {
    at = i;
    thumb().style.viewTransitionName = 'shot';
    morph(() => { thumb().style.viewTransitionName = ''; big.style.viewTransitionName = 'shot'; show(i); view.showModal(); });
  };
  const close = () => {
    const t = thumb();
    morph(() => { big.style.viewTransitionName = ''; t.style.viewTransitionName = 'shot'; view.close(); })
      .then(() => t.style.viewTransitionName = '');
  };
  shots.forEach((a, i) => a.addEventListener('click', e => { e.preventDefault(); open(i); }));
  view.addEventListener('click', close);
  view.addEventListener('cancel', e => { e.preventDefault(); close(); });   // Esc
  view.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') morph(() => show(at + 1));
    if (e.key === 'ArrowLeft') morph(() => show(at - 1));
  });
}
