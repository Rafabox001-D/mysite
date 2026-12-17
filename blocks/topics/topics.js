export default function decorate(block) {
  let label = 'Browse topics';
  const list = document.createElement('ul');
  list.className = 'topics-list';

  block.querySelectorAll(':scope > div > div').forEach((cell) => {
    const link = cell.querySelector('a');
    if (link) {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = link.getAttribute('href');
      a.textContent = link.textContent.trim();
      li.append(a);
      list.append(li);
    } else if (cell.textContent.trim()) {
      label = cell.textContent.trim();
    }
  });

  const nav = document.createElement('nav');
  nav.setAttribute('aria-label', label);
  const text = document.createElement('span');
  text.className = 'topics-label';
  text.textContent = label;
  nav.append(text, list);
  block.replaceChildren(nav);
}
