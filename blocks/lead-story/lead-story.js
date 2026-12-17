import { createOptimizedPicture } from '../../scripts/aem.js';

function el(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text) node.textContent = text;
  return node;
}

function buildMedia(cell, eager, fallback) {
  const source = cell && cell.querySelector('img');
  if (!source) return null;
  const sizes = eager
    ? [{ media: '(min-width: 900px)', width: '1200' }, { width: '800' }]
    : [{ width: '240' }];
  const picture = createOptimizedPicture(source.src, source.alt, eager, sizes);
  const img = picture.querySelector('img');
  ['width', 'height'].forEach((attr) => {
    img.setAttribute(attr, source.getAttribute(attr) || fallback[attr]);
  });
  const media = el('div', 'lead-story-media');
  media.append(picture);
  return media;
}

export default function decorate(block) {
  const isOpinion = block.classList.contains('opinion');
  const rows = [...block.children].map((row) => row.firstElementChild);
  const [imageCell, kickerCell, headlineCell, ...rest] = rows;
  const bylineCell = rest.pop();
  const standfirstCell = rest.shift();

  const media = buildMedia(
    imageCell,
    !isOpinion,
    isOpinion ? { width: '240', height: '240' } : { width: '1200', height: '675' },
  );

  const body = el('div', 'lead-story-body');
  if (kickerCell && kickerCell.textContent.trim()) {
    body.append(el('p', 'lead-story-kicker', kickerCell.textContent.trim()));
  }
  if (headlineCell) {
    const heading = el(isOpinion ? 'h3' : 'h1', 'lead-story-headline');
    const link = headlineCell.querySelector('a');
    if (link) {
      const a = document.createElement('a');
      a.href = link.getAttribute('href');
      a.textContent = link.textContent.trim();
      heading.append(a);
    } else {
      heading.textContent = headlineCell.textContent.trim();
    }
    body.append(heading);
  }
  if (standfirstCell && standfirstCell.textContent.trim()) {
    body.append(el('p', 'lead-story-standfirst', standfirstCell.textContent.trim()));
  }
  if (bylineCell && bylineCell.textContent.trim()) {
    body.append(el('p', 'lead-story-byline', bylineCell.textContent.trim()));
  }

  block.replaceChildren(...[media, body].filter(Boolean));
}
