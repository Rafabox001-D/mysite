/** Runs for pages with template: landing, after sections are decorated. */
export default function decorate(main) {
  main.querySelectorAll(':scope > .section.split').forEach((section) => {
    const reverse = section.querySelector('.story-list.mostread');
    section.classList.add(reverse ? 'split-reverse' : 'split-lead');
  });

  main.querySelectorAll('.default-content-wrapper').forEach((wrapper) => {
    const [first, second, ...others] = wrapper.children;
    if (first && second && !others.length
      && first.tagName === 'H2' && second.tagName === 'P') {
      wrapper.classList.add('section-head');
    }
  });

  main.querySelectorAll(':scope > .section').forEach((section) => {
    if (section.querySelector('.topics-wrapper')) section.classList.add('topics-band');
    if (section.dataset.id) section.id = section.dataset.id;
  });
}

/** The page is hidden until it is decorated, so scroll to a #hash target afterwards. */
export function loadLazy() {
  const { hash } = window.location;
  if (hash.length > 1) {
    document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView();
  }
}
