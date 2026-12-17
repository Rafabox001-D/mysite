export default function decorate(block) {
  const ordered = block.classList.contains('mostread');
  const list = document.createElement(ordered ? 'ol' : 'ul');
  list.className = 'story-list-items';
  list.setAttribute('role', 'list');

  [...block.children].forEach((row) => {
    const [metaCell, linkCell] = row.children;
    if (!linkCell || !linkCell.textContent.trim()) return;

    const li = document.createElement('li');
    const meta = document.createElement('span');
    meta.className = 'story-list-meta';
    meta.textContent = metaCell ? metaCell.textContent.trim() : '';
    if (ordered) meta.setAttribute('aria-hidden', 'true');

    const source = linkCell.querySelector('a');
    const headline = document.createElement(source ? 'a' : 'span');
    headline.className = 'story-list-headline';
    headline.textContent = linkCell.textContent.trim();
    if (source) headline.href = source.getAttribute('href');

    li.append(meta, headline);
    list.append(li);
  });

  block.replaceChildren(list);
}
