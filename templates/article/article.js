import { getMetadata, decorateIcons, toClassName } from '../../scripts/aem.js';
import { loadFragment } from '../../blocks/fragment/fragment.js';

const WPM = 200;
const SIDEBAR = '/fragments/article-sidebar';

function el(tag, className, html) {
  const e = document.createElement(tag);
  if (className) e.className = className;
  if (html) e.innerHTML = html;
  return e;
}

function readingTime(main) {
  const words = main.textContent.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / WPM));
}

function formatDate(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC',
  }).format(d);
}

function buildBreadcrumb(section, category) {
  const nav = el('nav', 'breadcrumb');
  nav.setAttribute('aria-label', 'Breadcrumb');
  const items = [['Home', '/']];
  if (section) items.push([section, `/search?q=${encodeURIComponent(section)}`]);
  if (category) items.push([category, `/search?q=${encodeURIComponent(category)}`]);
  const ol = el('ol');
  items.forEach(([label, href], i) => {
    const li = el('li');
    if (i === items.length - 1) {
      li.textContent = label;
      li.setAttribute('aria-current', 'page');
    } else {
      const a = el('a');
      a.href = href;
      a.textContent = label;
      li.append(a);
    }
    ol.append(li);
  });
  nav.append(ol);
  return nav;
}

function iconButton(name, label) {
  const b = el('button', 'icon-btn', `<span class="icon icon-${name}"></span>`);
  b.type = 'button';
  b.setAttribute('aria-label', label);
  return b;
}

function buildActions() {
  const wrap = el('div', 'byline-actions');
  const status = el('span', 'sr-only');
  status.setAttribute('role', 'status');

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      status.textContent = 'Link copied';
    } catch (e) {
      status.textContent = 'Could not copy the link';
    }
    setTimeout(() => { status.textContent = ''; }, 3000);
  };

  const share = iconButton('share', 'Share this article');
  share.addEventListener('click', async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: document.title, url: window.location.href });
      } catch (e) { /* the reader cancelled */ }
    } else {
      copy();
    }
  });

  const link = iconButton('link', 'Copy link');
  link.addEventListener('click', copy);

  const bookmark = iconButton('bookmark', 'Bookmark this article');
  bookmark.setAttribute('aria-pressed', 'false');
  bookmark.addEventListener('click', () => {
    const on = bookmark.getAttribute('aria-pressed') === 'true';
    bookmark.setAttribute('aria-pressed', String(!on));
  });

  wrap.append(share, link, bookmark, status);
  return wrap;
}

function buildByline(minutes) {
  const author = getMetadata('author');
  const date = formatDate(getMetadata('publication-date'));
  const row = el('div', 'byline');
  const info = el('div', 'byline-info');
  if (author) info.append(el('span', 'byline-author', author));
  const meta = [date, `${minutes} min read`].filter(Boolean).join(' · ');
  info.append(el('span', 'byline-meta', meta));
  row.append(info, buildActions());
  return row;
}

function buildTags() {
  // the pipeline publishes "tags" as one <meta property="article:tag"> per tag
  const raw = getMetadata('article:tag') || getMetadata('tags');
  const tags = raw.split(',').map((t) => t.trim()).filter(Boolean);
  if (!tags.length) return null;
  const ul = el('ul', 'article-tags');
  tags.forEach((t) => {
    const li = el('li');
    const a = el('a');
    a.href = `/search?q=${encodeURIComponent(t)}`;
    a.textContent = t;
    li.append(a);
    ul.append(li);
  });
  return ul;
}

/** An image paragraph followed by an italic paragraph becomes a figure with a caption. */
function decorateFigures(main) {
  main.querySelectorAll('.default-content-wrapper > p > picture:only-child').forEach((picture) => {
    const para = picture.parentElement;
    const next = para.nextElementSibling;
    const figure = document.createElement('figure');
    figure.append(picture);
    if (next && next.tagName === 'P' && next.children.length === 1
      && next.firstElementChild.tagName === 'EM'
      && next.textContent.trim() === next.firstElementChild.textContent.trim()) {
      const caption = document.createElement('figcaption');
      caption.textContent = next.textContent.trim();
      figure.append(caption);
      next.remove();
    }
    para.replaceWith(figure);
  });
}

/** The sidebar is authored once in /fragments/article-sidebar and filled in after load. */
function buildAside() {
  const aside = el('aside', 'article-aside');
  aside.setAttribute('aria-label', 'Newsletter and most read');
  loadFragment(SIDEBAR).then((fragment) => {
    if (!fragment) return;
    while (fragment.firstElementChild) aside.append(fragment.firstElementChild);
  }).catch((e) => {
    // eslint-disable-next-line no-console
    console.error('Failed to load the article sidebar', e);
  });
  return aside;
}

function buildLayout(section, tags) {
  const body = el('div', 'article-body');
  while (section.firstElementChild) body.append(section.firstElementChild);
  if (tags) body.append(tags);
  const layout = el('div', 'article-layout');
  layout.append(body, buildAside());
  section.append(layout);
}

export default function decorate(main) {
  // count words BEFORE adding generated content
  const minutes = readingTime(main);
  const section = getMetadata('section');
  const category = getMetadata('category');
  const description = getMetadata('description');

  const h1 = main.querySelector('h1');
  if (!h1) return; // missing content: leave the page as authored

  decorateFigures(main);

  const head = el('div', 'article-head');
  head.append(buildBreadcrumb(section, category));
  const kicker = [section, category].filter(Boolean).join(' · ');
  if (kicker) head.append(el('p', 'kicker', kicker));
  h1.before(head);
  head.append(h1);
  if (description) head.append(el('p', 'standfirst', description));
  head.append(buildByline(minutes));
  decorateIcons(head);

  const sections = [...main.querySelectorAll(':scope > .section')];
  const hero = sections[0].querySelector('figure');
  if (hero) hero.classList.add('article-hero');
  sections.forEach((s) => {
    if (s.querySelector('.cards-wrapper')) s.classList.add('keep-reading');
  });

  const tags = buildTags();
  if (sections.length > 1) buildLayout(sections[1], tags);
  else if (tags) sections[0].append(tags);
}

/** Highlight the nav link of the article's section once the header exists. */
export function loadLazy(doc) {
  const section = toClassName(getMetadata('section'));
  if (!section) return;
  let tries = 0;
  const timer = setInterval(() => {
    tries += 1;
    const links = doc.querySelectorAll('header nav a');
    if (links.length || tries > 50) {
      clearInterval(timer);
      links.forEach((a) => {
        if (toClassName(a.textContent) === section) a.setAttribute('aria-current', 'page');
      });
    }
  }, 100);
}
