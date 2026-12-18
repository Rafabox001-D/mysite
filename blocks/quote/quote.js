export default function decorate(block) {
  const [quotation, attribution] = [...block.children].map((row) => row.firstElementChild);

  const blockquote = document.createElement('blockquote');
  const text = document.createElement('p');
  text.className = 'quote-quotation';
  text.textContent = quotation ? quotation.textContent.trim() : '';
  blockquote.append(text);

  if (attribution && attribution.textContent.trim()) {
    const credit = document.createElement('p');
    credit.className = 'quote-attribution';
    const cite = document.createElement('cite');
    cite.textContent = attribution.textContent.trim();
    credit.append(cite);
    blockquote.append(credit);
  }

  block.replaceChildren(blockquote);
}
