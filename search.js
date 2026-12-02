'use strict';

const query = document.querySelector('#query');
const results = document.querySelector('#results');
const panel = document.querySelector('#search-results');
const count = document.querySelector('#result-count');
const contents = document.querySelector('#contents');
const toggle = document.querySelector('#contents-toggle');

function clean(text) {
  return text.replace(/\s+/g, ' ').trim();
}

const chapters = Array.from(document.querySelectorAll('.chapter'), (chapter) => {
  const heading = chapter.querySelector('h2');
  const title = clean(heading.textContent);
  const blocks = Array.from(
    chapter.querySelectorAll('h3, h4, p, td, th, li, pre'),
    (block) => clean(block.textContent)
  ).filter(Boolean);
  return {
    id: chapter.id,
    title,
    blocks,
    searchable: [title, ...blocks].join(' ').toLowerCase()
  };
});

function highlight(element, value, pattern) {
  let cursor = 0;
  for (const match of value.matchAll(pattern)) {
    element.append(value.slice(cursor, match.index));
    const mark = document.createElement('mark');
    mark.textContent = match[0];
    element.append(mark);
    cursor = match.index + match[0].length;
  }
  element.append(value.slice(cursor));
}

function updateResults() {
  const terms = [...new Set(clean(query.value).toLowerCase().split(' ').filter(Boolean))];
  panel.hidden = terms.length === 0;
  results.replaceChildren();
  if (panel.hidden) return;

  const escaped = terms.sort((a, b) => b.length - a.length).map(
    (term) => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  );
  const pattern = new RegExp(escaped.join('|'), 'gi');
  const matches = chapters.filter((item) => terms.every((term) => item.searchable.includes(term)));
  matches.sort((a, b) => {
    const rank = (item) => terms.filter((term) => item.title.toLowerCase().includes(term)).length;
    return rank(b) - rank(a);
  });
  count.textContent = matches.length
    ? `${matches.length} matching ${matches.length === 1 ? 'section' : 'sections'}`
    : 'No matches. Try another term or acronym.';

  for (const chapter of matches) {
    const item = document.createElement('li');
    const link = document.createElement('a');
    link.href = '#' + chapter.id;
    highlight(link, chapter.title, pattern);
    item.append(link);

    const block = chapter.blocks.find((value) => terms.some((term) => value.toLowerCase().includes(term)));
    if (block) {
      const match = block.search(pattern);
      const start = Math.max(0, match - 65);
      const end = Math.min(block.length, start + 190);
      const snippet = document.createElement('p');
      highlight(snippet, (start ? '…' : '') + block.slice(start, end) + (end < block.length ? '…' : ''), pattern);
      item.append(snippet);
    }
    results.append(item);
  }
}

query.addEventListener('input', updateResults);
document.addEventListener('keydown', (event) => {
  if (event.key === '/' && !event.altKey && !event.ctrlKey && !event.metaKey &&
      !event.target.closest('input, textarea, select, [contenteditable]')) {
    event.preventDefault();
    query.focus();
  }
  if (event.key === 'Escape' && document.activeElement === query) {
    query.value = '';
    updateResults();
  }
});

function showContents(open) {
  contents.classList.toggle('open', open);
  toggle.setAttribute('aria-expanded', String(open));
}

toggle.addEventListener('click', () => showContents(!contents.classList.contains('open')));
contents.addEventListener('click', (event) => {
  if (event.target.closest('a')) showContents(false);
});

function updateCurrentChapter() {
  const links = contents.querySelectorAll('a');
  for (const link of links) {
    if (link.hash === location.hash) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}
window.addEventListener('hashchange', updateCurrentChapter);
updateCurrentChapter();
document.querySelector('.search').hidden = false;
document.documentElement.classList.add('enhanced');
