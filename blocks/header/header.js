import { getMetadata } from '../../scripts/aem.js';
import { loadFragment } from '../fragment/fragment.js';

const isDesktop = window.matchMedia('(min-width: 900px)');
const DEFAULT_UTILITY = [['Daily newsletter', '/#newsletter'], ['RSS', '/rss.xml']];

/** Utility bar: today's date (built in JS, space reserved by CSS) and small links. */
function buildUtilityBar(nav) {
  const bar = document.createElement('div');
  bar.className = 'nav-utility-bar';

  const now = new Date();
  const date = document.createElement('time');
  date.className = 'nav-date';
  date.dateTime = now.toLocaleDateString('en-CA');
  date.textContent = new Intl.DateTimeFormat('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  }).format(now);

  const list = document.createElement('ul');
  list.className = 'nav-utility-links';
  const authored = nav.querySelector('.nav-utility');
  let links = authored ? [...authored.querySelectorAll('a')] : [];
  if (!links.length) {
    links = DEFAULT_UTILITY.map(([text, href]) => {
      const a = document.createElement('a');
      a.href = href;
      a.textContent = text;
      return a;
    });
  }
  links.forEach((a) => {
    a.classList.remove('button');
    a.classList.add('nav-utility-link');
    const li = document.createElement('li');
    li.append(a);
    list.append(li);
  });
  if (authored) authored.remove();

  bar.append(date, list);
  return bar;
}

/** Wordmark: a trailing "." in the authored text becomes the orange dot. */
function decorateBrand(nav) {
  const brand = nav.querySelector('.nav-brand');
  if (!brand) return;
  const label = brand.textContent.trim();
  const name = label.replace(/\.$/, '');
  const link = brand.querySelector('a') || document.createElement('a');
  if (!link.getAttribute('href')) link.href = '/';
  link.classList.remove('button');
  link.textContent = name;
  if (label.endsWith('.')) {
    const dot = document.createElement('span');
    dot.className = 'dot';
    dot.textContent = '.';
    link.append(dot);
  }
  link.setAttribute('aria-label', `${name} home`);
  brand.replaceChildren(link);
}

/** Search link becomes a round icon button; the text stays for screen readers. */
function decorateTools(nav) {
  const tools = nav.querySelector('.nav-tools');
  if (!tools) return;

  const search = tools.querySelector('a[href*="/search"]');
  if (search) {
    const icon = search.parentElement.querySelector('.icon');
    const label = search.textContent.trim() || 'Search';
    search.textContent = '';
    if (icon) search.append(icon);
    const text = document.createElement('span');
    text.className = 'sr-only';
    text.textContent = label;
    search.append(text);
    search.classList.add('nav-search');
  }

  tools.querySelectorAll('a').forEach((a) => {
    a.classList.remove('button', 'primary', 'secondary');
    if (a !== search) a.classList.add('nav-cta');
  });
}

export default async function decorate(block) {
  const navMeta = getMetadata('nav');
  const navPath = navMeta ? new URL(navMeta, window.location).pathname : '/nav';
  const fragment = await loadFragment(navPath);

  block.textContent = '';
  const nav = document.createElement('nav');
  nav.id = 'nav';
  nav.setAttribute('aria-label', 'Main');
  while (fragment.firstElementChild) nav.append(fragment.firstElementChild);

  [...nav.children].forEach((section, i) => {
    if (i === 0) section.classList.add('nav-brand');
    else if (section.querySelector('ul')) section.classList.add('nav-sections');
    else if (section.querySelector('a[href*="/search"]')) section.classList.add('nav-tools');
    else section.classList.add('nav-utility');
  });

  const bar = buildUtilityBar(nav);
  decorateBrand(nav);
  decorateTools(nav);

  const sections = nav.querySelector('.nav-sections');
  if (sections) sections.id = 'nav-sections';

  const hamburger = document.createElement('button');
  hamburger.type = 'button';
  hamburger.className = 'nav-hamburger';
  hamburger.setAttribute('aria-controls', 'nav-sections');
  hamburger.innerHTML = '<span class="nav-hamburger-icon"></span>';

  const setMenu = (open) => {
    nav.setAttribute('aria-expanded', String(open));
    hamburger.setAttribute('aria-expanded', String(open));
    hamburger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    document.body.style.overflowY = open && !isDesktop.matches ? 'hidden' : '';
  };
  setMenu(false);
  hamburger.addEventListener('click', () => {
    setMenu(nav.getAttribute('aria-expanded') !== 'true');
  });
  nav.addEventListener('keydown', (e) => {
    if (e.code === 'Escape' && !isDesktop.matches) {
      setMenu(false);
      hamburger.focus();
    }
  });
  isDesktop.addEventListener('change', () => setMenu(false));

  // DOM order = tab order: brand, menu button, links, tools
  const brand = nav.querySelector('.nav-brand');
  if (brand) brand.after(hamburger);
  else nav.prepend(hamburger);

  const wrapper = document.createElement('div');
  wrapper.className = 'nav-wrapper';
  wrapper.append(bar, nav);
  block.append(wrapper);
}
