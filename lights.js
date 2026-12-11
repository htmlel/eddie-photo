// The light switch, shared by every page.
const root = document.documentElement;
const lights = document.getElementById('lights');
const dark = () => (root.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')) === 'dark';
const label = () => { lights.textContent = dark() ? 'Lights on' : 'Lights off'; };
lights.hidden = false;
label();
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', label);
lights.addEventListener('click', () => {
  root.dataset.theme = dark() ? 'light' : 'dark';
  try { localStorage.setItem('theme', root.dataset.theme); } catch {}
  label();
});
