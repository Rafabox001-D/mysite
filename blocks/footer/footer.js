import { getMetadata } from '../../scripts/aem.js';
import { loadFragment } from '../fragment/fragment.js';

/** Wordmark: a trailing "." becomes the orange dot. */
function decorateWordmark(section) {
  const mark = section && section.querySelector('p');
  if (!mark) return;
  const label = mark.textContent.trim();
  if (!label.endsWith('.')) return;
  const dot = document.createElement('span');
  dot.className = 'dot';
  dot.textContent = '.';
  mark.textContent = label.slice(0, -1);
  mark.append(dot);
  mark.classList.add('footer-wordmark');
}

/** Each heading plus the list after it becomes one column. */
function buildColumns(section) {
  if (!section) return;
  const wrapper = section.querySelector('.default-content-wrapper') || section;
  const columns = [];
  [...wrapper.children].forEach((node) => {
    if (/^H[1-6]$/.test(node.tagName) || !columns.length) {
      const col = document.createElement('div');
      col.className = 'footer-col';
      columns.push(col);
    }
    columns[columns.length - 1].append(node);
  });
  wrapper.replaceChildren(...columns);
}

export default async function decorate(block) {
  const footerMeta = getMetadata('footer');
  block.textContent = '';
  const footerPath = footerMeta ? new URL(footerMeta, window.location).pathname : '/footer';
  const fragment = await loadFragment(footerPath);

  const footer = document.createElement('div');
  footer.className = 'footer-inner';
  while (fragment.firstElementChild) footer.append(fragment.firstElementChild);

  const [brand, links, legal] = footer.children;
  if (brand) brand.classList.add('footer-brand');
  if (links) links.classList.add('footer-links');
  if (legal) legal.classList.add('footer-legal');
  decorateWordmark(brand);
  buildColumns(links);

  block.append(footer);
}
