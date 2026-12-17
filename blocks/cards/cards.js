import { createOptimizedPicture } from '../../scripts/aem.js';

/** "kicker / headline / byline" typed as one paragraph with line breaks becomes three paragraph. */
function splitLines(body) {
  const [first] = body.children;
  if (body.children.length !== 1 || first.tagName !== 'P' || !first.querySelector('br')) return;
  const parts = first.innerHTML.split(/<br\s*\/?>/i).map((html) => html.trim()).filter(Boolean);
  body.replaceChildren(...parts.map((html) => {
    const p = document.createElement('p');
    p.innerHTML = html;
    return p;
  }));
}

function labelLines(body) {
  const [kicker, title, byline] = body.querySelectorAll(':scope > p');
  if (!kicker || !title || !byline) return;
  kicker.className = 'cards-kicker';
  title.className = 'cards-title';
  byline.className = 'cards-byline';
}

export default function decorate(block) {
  const ul = document.createElement('ul');
  [...block.children].forEach((row) => {
    const li = document.createElement('li');
    while (row.firstElementChild) li.append(row.firstElementChild);
    [...li.children].forEach((div) => {
      const isImage = div.children.length === 1 && div.querySelector('picture');
      div.className = isImage ? 'cards-card-image' : 'cards-card-body';
      if (!isImage) {
        splitLines(div);
        labelLines(div);
      }
    });
    ul.append(li);
  });

  ul.querySelectorAll('picture > img').forEach((img) => {
    const picture = createOptimizedPicture(img.src, img.alt, false, [{ width: '750' }]);
    const optimized = picture.querySelector('img');
    optimized.width = 750;
    optimized.height = 500;
    img.closest('picture').replaceWith(picture);
  });

  block.replaceChildren(ul);
}
