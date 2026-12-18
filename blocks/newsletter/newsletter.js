let counter = 0;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function text(row) {
  return row ? row.textContent.trim() : '';
}

export default function decorate(block) {
  const rows = [...block.children];
  const title = text(rows[0]);
  const intro = text(rows[1]);
  const button = text(rows[2]) || 'Sign me up';
  const label = text(rows[3]) || 'Email address';
  const done = text(rows[4]) || "Thanks! You're on the list.";

  counter += 1;
  const id = `newsletter-email-${counter}`;
  const errorId = `newsletter-error-${counter}`;

  const copy = document.createElement('div');
  copy.className = 'newsletter-copy';
  if (title) {
    const heading = document.createElement('h2');
    heading.className = 'newsletter-title';
    heading.textContent = title;
    copy.append(heading);
  }
  if (intro) {
    const p = document.createElement('p');
    p.className = 'newsletter-text';
    p.textContent = intro;
    copy.append(p);
  }

  const form = document.createElement('form');
  form.noValidate = true;

  const labelEl = document.createElement('label');
  labelEl.htmlFor = id;
  labelEl.textContent = label;

  const input = document.createElement('input');
  input.type = 'email';
  input.id = id;
  input.name = 'email';
  input.required = true;
  input.autocomplete = 'email';
  input.placeholder = 'you@example.com';
  input.setAttribute('aria-describedby', errorId);

  const submit = document.createElement('button');
  submit.type = 'submit';
  submit.textContent = button;

  const row = document.createElement('div');
  row.className = 'newsletter-row';
  row.append(input, submit);

  const error = document.createElement('p');
  error.className = 'newsletter-error';
  error.id = errorId;
  error.setAttribute('aria-live', 'polite');

  form.append(labelEl, row, error);

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const value = input.value.trim();
    let message = '';
    if (!value) message = 'Enter your email address.';
    else if (!EMAIL.test(value)) message = 'Enter a valid email address, like you@example.com.';

    if (message) {
      error.textContent = message;
      input.setAttribute('aria-invalid', 'true');
      input.focus();
      return;
    }

    // No backend: nothing is sent anywhere. Replace the form with a confirmation.
    const confirmation = document.createElement('p');
    confirmation.className = 'newsletter-done';
    confirmation.setAttribute('role', 'status');
    confirmation.tabIndex = -1;
    confirmation.textContent = done;
    form.replaceWith(confirmation);
    confirmation.focus();
  });

  input.addEventListener('input', () => {
    if (input.getAttribute('aria-invalid')) {
      input.removeAttribute('aria-invalid');
      error.textContent = '';
    }
  });

  block.replaceChildren(copy, form);
}
