function cellContent(row) {
  const cell = row.firstElementChild;
  if (!cell) return [];
  const only = cell.children.length === 1 && cell.firstElementChild.tagName === 'P';
  return [...(only ? cell.firstElementChild : cell).childNodes];
}

export default function decorate(block) {
  const rows = [...block.children];
  let title = 'Key takeaways';
  const strong = rows[0] && rows[0].querySelector('strong');
  if (strong && rows[0].textContent.trim() === strong.textContent.trim()) {
    title = strong.textContent.trim();
    rows.shift();
  }

  const heading = document.createElement('h2');
  heading.className = 'takeaways-title';
  heading.textContent = title;

  const list = document.createElement('ul');
  rows.forEach((row) => {
    if (!row.textContent.trim()) return;
    const li = document.createElement('li');
    li.append(...cellContent(row));
    list.append(li);
  });

  block.replaceChildren(heading, list);
}
