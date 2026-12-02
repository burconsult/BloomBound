const cards = Array.from(document.querySelectorAll<HTMLElement>('.model-card'), element => ({
  element,
  searchText: [element.querySelector('h3')?.textContent, element.querySelector('.model-author')?.textContent]
    .join(' ').toLocaleLowerCase(),
}));
const search = document.querySelector<HTMLInputElement>('#model-search')!;
const category = document.querySelector<HTMLSelectElement>('#model-category')!;
const count = document.querySelector<HTMLElement>('#match-count')!;
const summary = document.querySelector<HTMLElement>('.collection-summary')!;
const empty = document.querySelector<HTMLElement>('.empty-collection')!;
const printButton = document.querySelector<HTMLButtonElement>('[data-print]')!;

function updateResults() {
  const query = search.value.trim().toLocaleLowerCase();
  let matches = 0;
  for (const { element, searchText } of cards) {
    const visible = searchText.includes(query) && (!category.value || element.dataset.category === category.value);
    element.hidden = !visible;
    if (visible) matches++;
  }
  const filtered = Boolean(query || category.value);
  count.textContent = filtered ? `${matches} of ${cards.length} models` : `${matches} models`;
  summary.hidden = filtered;
  empty.hidden = matches > 0;
}

search.addEventListener('input', updateResults);
category.addEventListener('change', updateResults);
document.querySelector('[data-clear]')!.addEventListener('click', () => {
  search.value = '';
  category.value = '';
  updateResults();
  search.focus();
});
printButton.addEventListener('click', () => window.print());
printButton.hidden = false;
document.querySelector<HTMLElement>('[data-filter-tools]')!.hidden = false;
updateResults();
