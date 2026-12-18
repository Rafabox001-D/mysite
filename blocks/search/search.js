import { createOptimizedPicture } from '../../scripts/aem.js';

const INDEX_URL = '/query-index.json?limit=500';
const DEBOUNCE_MS = 200;
// how strongly a match in each field ranks a result
const WEIGHTS = {
  title: 4, tags: 3, section: 3, description: 1,
};

let indexPromise;

/** Lowercase and strip accents, so "Securíty" matches "security". */
function fold(value) {
  return String(value || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

function isWordChar(ch) {
  return /[\p{L}\p{N}]/u.test(ch);
}

/** Positions where `term` starts a word in `text` ("ai" matches "AI", not "said"). */
function findStarts(text, term) {
  const starts = [];
  let at = text.indexOf(term);
  while (at !== -1) {
    if (at === 0 || !isWordChar(text[at - 1])) starts.push(at);
    at = text.indexOf(term, at + 1);
  }
  return starts;
}

function prepare(row) {
  const raw = Array.isArray(row.tags) ? row.tags : String(row.tags || '').split(',');
  const tags = raw.map((tag) => String(tag).trim()).filter(Boolean);
  return {
    ...row,
    tags,
    folded: {
      title: fold(row.title),
      description: fold(row.description),
      section: fold(row.section),
      tags: tags.map((tag) => fold(tag)).join(' | '),
    },
  };
}

/** The index is fetched once and kept in memory; a failed request can be retried. */
function loadIndex() {
  if (!indexPromise) {
    indexPromise = fetch(INDEX_URL)
      .then((resp) => {
        if (!resp.ok) throw new Error(`Index request failed: ${resp.status}`);
        return resp.json();
      })
      .then((json) => (json.data || []).map(prepare))
      .catch((e) => {
        indexPromise = undefined;
        throw e;
      });
  }
  return indexPromise;
}

function newest(a, b) {
  return String(b.publicationDate).localeCompare(String(a.publicationDate));
}

/** Every word of the query must start a word in the title, description, section or tags. */
function search(items, query) {
  const terms = fold(query).split(/\s+/).filter(Boolean);
  const scored = [];
  items.forEach((item) => {
    let score = 0;
    const matchesAll = terms.every((term) => {
      const points = Object.entries(WEIGHTS).reduce((sum, [field, weight]) => (
        findStarts(item.folded[field], term).length ? sum + weight : sum
      ), 0);
      score += points;
      return points > 0;
    });
    if (matchesAll) scored.push({ item, score });
  });
  return scored
    .sort((a, b) => b.score - a.score || newest(a.item, b.item))
    .map(({ item }) => item);
}

/** Wraps matched words in <mark>, built from text nodes (no innerHTML). */
function highlight(text, terms) {
  const folded = fold(text);
  const fragment = document.createDocumentFragment();
  // folding can change the length of rare characters; skip highlighting then
  if (!terms.length || folded.length !== text.length) {
    fragment.append(text);
    return fragment;
  }
  const marked = new Array(text.length).fill(false);
  terms.forEach((term) => {
    findStarts(folded, term).forEach((start) => {
      for (let i = start; i < start + term.length; i += 1) marked[i] = true;
    });
  });
  let from = 0;
  while (from < text.length) {
    let to = from;
    while (to < text.length && marked[to] === marked[from]) to += 1;
    const chunk = text.slice(from, to);
    if (marked[from]) {
      const mark = document.createElement('mark');
      mark.textContent = chunk;
      fragment.append(mark);
    } else {
      fragment.append(chunk);
    }
    from = to;
  }
  return fragment;
}

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC',
  }).format(date);
}

function updateUrl(query) {
  const url = new URL(window.location.href);
  if (query) url.searchParams.set('q', query);
  else url.searchParams.delete('q');
  window.history.replaceState(null, '', url);
}

function buildResult(item, terms) {
  const li = document.createElement('li');
  li.className = 'search-result';

  if (item.image) {
    // decorative: the title link next to it carries the meaning
    const link = document.createElement('a');
    link.className = 'search-result-image';
    link.href = item.path;
    link.tabIndex = -1;
    link.setAttribute('aria-hidden', 'true');
    const { pathname } = new URL(item.image, window.location.href);
    const picture = createOptimizedPicture(pathname, '', false, [{ width: '750' }]);
    const img = picture.querySelector('img');
    img.width = 750;
    img.height = 500;
    link.append(picture);
    li.append(link);
  }

  const body = document.createElement('div');
  body.className = 'search-result-body';

  const kicker = [item.section, item.category].filter(Boolean).join(' · ');
  if (kicker) {
    const p = document.createElement('p');
    p.className = 'search-result-kicker';
    p.append(highlight(kicker, terms));
    body.append(p);
  }

  const title = document.createElement('h2');
  title.className = 'search-result-title';
  const titleLink = document.createElement('a');
  titleLink.href = item.path;
  titleLink.append(highlight(item.title, terms));
  title.append(titleLink);
  body.append(title);

  if (item.description) {
    const desc = document.createElement('p');
    desc.className = 'search-result-desc';
    desc.append(highlight(item.description, terms));
    body.append(desc);
  }

  const date = formatDate(item.publicationDate);
  if (date) {
    const p = document.createElement('p');
    p.className = 'search-result-date';
    const time = document.createElement('time');
    time.dateTime = item.publicationDate;
    time.textContent = date;
    p.append(time);
    body.append(p);
  }

  li.append(body);
  return li;
}

export default function decorate(block) {
  const labelText = block.textContent.trim() || 'Search articles';
  const initial = new URLSearchParams(window.location.search).get('q') || '';

  const form = document.createElement('form');
  form.setAttribute('role', 'search');

  const label = document.createElement('label');
  label.className = 'search-label';
  label.htmlFor = 'search-input';
  label.textContent = labelText;

  const input = document.createElement('input');
  input.className = 'search-input';
  input.id = 'search-input';
  input.type = 'search';
  input.name = 'q';
  input.autocomplete = 'off';
  input.value = initial;
  form.append(label, input);

  // announces the number of results to screen readers
  const status = document.createElement('p');
  status.className = 'search-status';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');

  const output = document.createElement('div');
  output.className = 'search-output';

  block.replaceChildren(form, status, output);

  let items;
  let latest = 0;

  const message = (className, text) => {
    const p = document.createElement('p');
    p.className = className;
    p.textContent = text;
    return p;
  };

  const showHint = () => {
    status.textContent = '';
    output.removeAttribute('aria-busy');
    output.replaceChildren(message(
      'search-hint',
      'Type a word to search, such as “security” or “semiconductors”.',
    ));
  };

  const showLoading = () => {
    status.textContent = 'Loading articles…';
    output.setAttribute('aria-busy', 'true');
    output.replaceChildren();
  };

  const showError = (retry) => {
    status.textContent = '';
    output.removeAttribute('aria-busy');
    const box = document.createElement('div');
    box.className = 'search-error';
    box.setAttribute('role', 'alert');
    const retryButton = document.createElement('button');
    retryButton.type = 'button';
    retryButton.className = 'search-retry';
    retryButton.textContent = 'Try again';
    retryButton.addEventListener('click', retry);
    box.append(
      message('search-error-text', 'Search isn’t available right now. Please try again.'),
      retryButton,
    );
    output.replaceChildren(box);
  };

  const showResults = (list, query) => {
    output.removeAttribute('aria-busy');
    if (!list.length) {
      status.textContent = `No articles match “${query}”.`;
      output.replaceChildren(message(
        'search-empty',
        'No results. Try a shorter or different word, or pick a section from the menu.',
      ));
      return;
    }
    const terms = fold(query).split(/\s+/).filter(Boolean);
    const noun = list.length === 1 ? 'article matches' : 'articles match';
    status.textContent = `${list.length} ${noun} “${query}”.`;
    const ul = document.createElement('ul');
    ul.className = 'search-results';
    list.forEach((item) => ul.append(buildResult(item, terms)));
    output.replaceChildren(ul);
  };

  const run = async () => {
    const query = input.value.trim();
    updateUrl(query);
    latest += 1;
    const current = latest;
    if (!query) {
      showHint();
      return;
    }
    if (!items) {
      showLoading();
      try {
        items = await loadIndex();
      } catch (e) {
        if (current === latest) showError(run);
        return;
      }
    }
    if (current === latest) showResults(search(items, query), query);
  };

  let timer;
  input.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(run, DEBOUNCE_MS);
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    clearTimeout(timer);
    run();
  });

  // fetch the index early: on first interaction, or when the block is near the viewport
  const warmUp = () => loadIndex().catch(() => {});
  input.addEventListener('focus', warmUp, { once: true });
  const observer = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) {
      observer.disconnect();
      warmUp();
    }
  }, { rootMargin: '200px' });
  observer.observe(block);

  if (initial) run();
  else showHint();
}
