// app.js — routing and views for StatAtlas.
// Three hash routes, each a real page reached by a link:
//   #/                    the board: leaders, chart, sortable table
//   #/country/<slug>     one country's full indicator set
//   #/compare/<a>+<b>    up to three countries side by side
//   #/about              sources and how to read the figures
// All state lives in this file; every control re-renders its view.

const view = document.getElementById('view');

let currentIndicator = 'population';
let sortKey = 'population';
let sortDir = -1; // -1 = largest first, 1 = smallest first
let searchText = '';
const compareSet = new Set();

function indicatorByKey(key) {
  return INDICATORS.find((i) => i.key === key) || INDICATORS[0];
}

function countryBySlug(slug) {
  return COUNTRIES.find((c) => c.slug === slug);
}

function yearFor(indicator) {
  if (indicator.key === 'lifeExpectancy') return '2023';
  if (indicator.key === 'unemployment') return '2025';
  return '2024';
}

// Sort two countries by the active sort key: text keys compare as text,
// indicator keys compare as numbers. `sortDir` flips the order.
function compareRows(a, b) {
  const av = a[sortKey];
  const bv = b[sortKey];
  if (typeof av === 'string') return av.localeCompare(bv) * sortDir;
  return (av - bv) * sortDir;
}

// --- shared pieces -------------------------------------------------------

function countryLink(c) {
  return '<a href="#/country/' + c.slug + '">' + esc(c.name) + '</a>';
}

function leadersStrip() {
  const best = (key, fmt) => {
    const rows = COUNTRIES.slice().sort((a, b) => b[key] - a[key]);
    return { country: rows[0], text: fmt(rows[0][key]) };
  };
  const items = [
    { label: 'Largest population', ...best('population', (v) => formatShort(indicatorByKey('population'), v)) },
    { label: 'Largest economy', ...best('gdp', (v) => formatShort(indicatorByKey('gdp'), v)) },
    { label: 'Highest GDP per capita', ...best('gdpPerCapita', (v) => formatValue(indicatorByKey('gdpPerCapita'), v)) },
    { label: 'Fastest GDP growth', ...best('gdpGrowth', (v) => formatValue(indicatorByKey('gdpGrowth'), v)) },
    { label: 'Longest life expectancy', ...best('lifeExpectancy', (v) => formatValue(indicatorByKey('lifeExpectancy'), v)) },
  ];
  // Lowest unemployment is the smallest value, not the largest, so it is
  // computed separately instead of through `best`.
  const least = COUNTRIES.slice().sort((a, b) => a.unemployment - b.unemployment)[0];
  items.push({ label: 'Lowest unemployment', country: least, text: formatValue(indicatorByKey('unemployment'), least.unemployment) });
  return (
    '<section class="leaders" aria-label="Leaders in this set">' +
    items.map((it) =>
      '<div class="leader"><div class="leader-label">' + esc(it.label) + '</div>' +
      '<div class="leader-country">' + countryLink(it.country) + '</div>' +
      '<div class="leader-value">' + esc(it.text) + '</div></div>'
    ).join('') +
    '</section>'
  );
}

function compareTray() {
  if (compareSet.size === 0) return '';
  const names = Array.from(compareSet).map((s) => countryBySlug(s).name).join(', ');
  const href = '#/compare/' + Array.from(compareSet).join('+');
  return (
    '<div class="tray" role="status">Comparing <strong>' + esc(names) + '</strong> ' +
    '<a class="button" href="' + href + '">Compare now</a> ' +
    '<button class="button ghost" data-action="clear-compare">Clear</button></div>'
  );
}

// --- board view ----------------------------------------------------------

function boardView() {
  const indicator = indicatorByKey(currentIndicator);
  const q = searchText.trim().toLowerCase();
  let rows = COUNTRIES.filter((c) =>
    !q || c.name.toLowerCase().includes(q) || c.region.toLowerCase().includes(q) || c.capital.toLowerCase().includes(q)
  );
  rows = rows.slice().sort(compareRows);

  const picker = INDICATORS.map((ind) =>
    '<button class="pill' + (ind.key === currentIndicator ? ' is-active' : '') +
    '" data-action="pick-indicator" data-key="' + ind.key + '">' + esc(ind.label) + '</button>'
  ).join('');

  const head = ['Country', 'Region'].concat(INDICATORS.map((i) => i.label));
  const headHtml = head.map((label, idx) => {
    const key = idx === 0 ? 'name' : idx === 1 ? 'region' : INDICATORS[idx - 2].key;
    const arrow = sortKey === key ? (sortDir === -1 ? ' ▼' : ' ▲') : '';
    return '<th><button class="th-sort" data-action="sort" data-key="' + key + '">' + esc(label) + arrow + '</button></th>';
  }).join('');

  const bodyHtml = rows.map((c) => {
    const cells = INDICATORS.map((ind) =>
      '<td class="num">' + esc(formatValue(ind, c[ind.key])) + '</td>'
    ).join('');
    const checked = compareSet.has(c.slug) ? ' checked' : '';
    const disabled = !compareSet.has(c.slug) && compareSet.size >= 3 ? ' disabled' : '';
    return (
      '<tr><td><label class="row-pick"><input type="checkbox" data-action="toggle-compare" data-slug="' +
      c.slug + '"' + checked + disabled + '> ' + countryLink(c) + '</label></td>' +
      '<td>' + esc(c.region) + '</td>' + cells + '</tr>'
    );
  }).join('');

  view.innerHTML =
    '<section class="hero"><h1>Eight countries, eight indicators, one page.</h1>' +
    '<p>StatAtlas gathers the headline numbers for eight major economies — population, GDP, GDP per capita, growth, life expectancy, unemployment and more — from the World Bank\u2019s World Development Indicators. Pick an indicator to chart it, sort any column, or tick up to three countries to compare them side by side.</p></section>' +
    leadersStrip() +
    '<section class="panel"><h2>Chart: <span id="chart-title">' + esc(indicator.label) + ' (' + yearFor(indicator) + ')</span></h2>' +
    '<div class="picker" role="group" aria-label="Choose an indicator">' + picker + '</div>' +
    barChart(indicator, null, true) +
    '<p class="source-line">Source: ' + esc(SOURCES.main) + ' · ' + yearFor(indicator) + '. Bars are drawn from the published values; nothing is estimated.</p></section>' +
    '<section class="panel"><h2>All countries, all indicators</h2>' +
    '<div class="table-tools"><input id="search" type="search" placeholder="Search a country, region or capital\u2026" value="' + esc(searchText) + '" aria-label="Search countries">' +
    '<span class="hint">Tick up to 3 countries to compare them.</span></div>' +
    compareTray() +
    '<div class="table-wrap"><table><thead><tr>' + headHtml + '</tr></thead><tbody>' +
    (bodyHtml || '<tr><td colspan="10">No country matches that search.</td></tr>') +
    '</tbody></table></div>' +
    '<p class="source-line">Figures: ' + esc(SOURCES.years) + '</p></section>' +
    '<section class="panel world"><h2>The world in one line</h2><p>' + esc(SOURCES.world) + '</p>' +
    '<p><a href="#/about">How to read these figures and where they come from</a></p></section>';
}

// --- country view --------------------------------------------------------

function countryView(slug) {
  const c = countryBySlug(slug);
  if (!c) { view.innerHTML = '<p class="panel">Unknown country. <a href="#/">Back to the board</a>.</p>'; return; }
  const idx = COUNTRIES.findIndex((x) => x.slug === slug);
  const prev = COUNTRIES[(idx - 1 + COUNTRIES.length) % COUNTRIES.length];
  const next = COUNTRIES[(idx + 1) % COUNTRIES.length];

  const cards = INDICATORS.map((ind) => statCard(ind, c[ind.key], yearFor(ind))).join('');

  // Where this country ranks in the set, for every indicator.
  const ranks = INDICATORS.map((ind) => {
    const sorted = COUNTRIES.slice().sort((a, b) => b[ind.key] - a[ind.key]);
    const rank = sorted.findIndex((x) => x.slug === slug) + 1;
    return { label: ind.label, rank };
  });
  const rankHtml = ranks.map((r) =>
    '<li><span>' + esc(r.label) + '</span><strong>#' + r.rank + ' of 8</strong></li>'
  ).join('');

  const indicator = indicatorByKey(currentIndicator);
  view.innerHTML =
    '<p class="crumbs"><a href="#/">Board</a> / ' + esc(c.region) + '</p>' +
    '<section class="hero country-hero"><p class="kicker">' + esc(c.region) + ' · Capital ' + esc(c.capital) + '</p>' +
    '<h1>' + esc(c.name) + '</h1><p>' + esc(c.note) + '</p></section>' +
    '<section class="stat-grid">' + cards + '</section>' +
    '<section class="panel"><h2>Where ' + esc(c.name) + ' ranks in this set</h2>' +
    '<ul class="rank-list">' + rankHtml + '</ul></section>' +
    '<section class="panel"><h2>Chart: ' + esc(indicator.label) + ' (' + yearFor(indicator) + ') — ' + esc(c.name) + ' highlighted</h2>' +
    '<div class="picker" role="group" aria-label="Choose an indicator">' +
    INDICATORS.map((ind) =>
      '<button class="pill' + (ind.key === currentIndicator ? ' is-active' : '') +
      '" data-action="pick-indicator" data-key="' + ind.key + '">' + esc(ind.label) + '</button>'
    ).join('') + '</div>' +
    barChart(indicator, slug, true) +
    '<p class="source-line">Source: ' + esc(SOURCES.main) + ' · ' + yearFor(indicator) + '.</p></section>' +
    '<nav class="pager"><a href="#/country/' + prev.slug + '">← ' + esc(prev.name) + '</a>' +
    '<a href="#/">All countries</a>' +
    '<a href="#/country/' + next.slug + '">' + esc(next.name) + ' →</a></nav>' +
    '<p class="source-line">Figures: ' + esc(SOURCES.years) + '</p>';
}

// --- compare view ----------------------------------------------------------

function compareView(slugs) {
  const picked = slugs.map(countryBySlug).filter(Boolean).slice(0, 3);
  if (picked.length < 2) {
    view.innerHTML = '<section class="panel"><h1>Compare countries</h1>' +
      '<p>Pick two or three countries on the <a href="#/">board</a> — tick the boxes beside their names — then come back here to see them side by side.</p></section>';
    return;
  }
  const head = '<th>Indicator</th>' + picked.map((c) => '<th>' + countryLink(c) + '</th>').join('');
  const rowsHtml = INDICATORS.map((ind) => {
    const cells = picked.map((c) => {
      const max = Math.max.apply(null, picked.map((x) => x[ind.key]));
      const min = Math.min.apply(null, picked.map((x) => x[ind.key]));
      const width = min < 0 ? ((c[ind.key] - min) / (max - min)) * 100 : (c[ind.key] / max) * 100;
      return '<td><div class="mini-bar"><span style="width:' + Math.max(width, 2).toFixed(1) + '%"></span></div>' +
        '<span class="num">' + esc(formatValue(ind, c[ind.key])) + '</span> <span class="muted">(' + yearFor(ind) + ')</span></td>';
    }).join('');
    return '<tr><th scope="row">' + esc(ind.label) + '</th>' + cells + '</tr>';
  }).join('');

  view.innerHTML =
    '<p class="crumbs"><a href="#/">Board</a> / Compare</p>' +
    '<section class="hero"><h1>' + picked.map((c) => esc(c.name)).join(' vs ') + '</h1>' +
    '<p>Side by side on all eight indicators. Bars are scaled within the picked countries, so the longest bar in each row is the largest value among them.</p></section>' +
    '<section class="panel"><div class="table-wrap"><table class="compare-table"><thead><tr>' + head + '</tr></thead><tbody>' + rowsHtml + '</tbody></table></div>' +
    '<p class="source-line">Source: ' + esc(SOURCES.main) + '. ' + esc(SOURCES.years) + '</p></section>' +
    '<p><a href="#/">← Back to the board</a></p>';
}

// --- about view ------------------------------------------------------------

function aboutView() {
  view.innerHTML =
    '<section class="hero"><h1>About StatAtlas</h1>' +
    '<p>StatAtlas is a small, fast reference for the headline statistics of eight major economies. It is built to answer the question a visitor actually arrives with — how big is this country, how rich, how fast is it growing, how long do people live there — with the number, its year and its source, and nothing else in the way.</p></section>' +
    '<section class="panel"><h2>Where the numbers come from</h2>' +
    '<p>Every figure is a published value from the <strong>World Bank, World Development Indicators</strong>, checked on 28 November 2026. ' + esc(SOURCES.years) + '</p>' +
    '<p>Life expectancy is shown for 2023 because that is the latest year the World Bank has published for this indicator; the other headline indicators are published through 2024. Unemployment is the World Bank\u2019s modelled ILO estimate for 2025.</p>' +
    '<p>' + esc(SOURCES.world) + '</p></section>' +
    '<section class="panel"><h2>How to read the figures</h2>' +
    '<ul class="read-list"><li><strong>GDP</strong> is nominal GDP in current US dollars — the size of the economy at market prices, not adjusted for purchasing power.</li>' +
    '<li><strong>GDP per capita</strong> divides that GDP by the population; it is an average, not a typical income.</li>' +
    '<li><strong>GDP growth</strong> is the annual change in real GDP, in percent.</li>' +
    '<li><strong>Life expectancy</strong> is the years a newborn would live if mortality patterns of that year stayed the same throughout its life.</li>' +
    '<li><strong>Unemployment</strong> is the share of the labour force without work but available for and seeking employment.</li></ul></section>' +
    '<section class="panel"><h2>Eight countries</h2><p>' +
    COUNTRIES.map(countryLink).join(' · ') +
    ' — chosen as eight of the world\u2019s largest economies across Asia, Europe, North America and South America.</p>' +
    '<p><a href="#/">← Back to the board</a></p></section>';
}

// --- router ----------------------------------------------------------------

function route() {
  const hash = location.hash || '#/';
  const parts = hash.replace(/^#\/?/, '').split('/');
  if (parts[0] === 'country' && parts[1]) countryView(parts[1]);
  else if (parts[0] === 'compare' && parts[1]) compareView(parts[1].split('+'));
  else if (parts[0] === 'about') aboutView();
  else boardView();
  const search = document.getElementById('search');
  if (search) {
    search.addEventListener('input', (e) => { searchText = e.target.value; renderTableOnly(); });
    search.addEventListener('keydown', (e) => { if (e.key === 'Enter') e.preventDefault(); });
  }
  window.scrollTo(0, 0);
}

// Re-render only the table body while typing in the search box, so the
// input keeps focus instead of being rebuilt on every keystroke.
function renderTableOnly() {
  const q = searchText.trim().toLowerCase();
  const rows = COUNTRIES.filter((c) =>
    !q || c.name.toLowerCase().includes(q) || c.region.toLowerCase().includes(q) || c.capital.toLowerCase().includes(q)
  ).slice().sort(compareRows);
  const tbody = document.querySelector('#view tbody');
  if (!tbody) return;
  tbody.innerHTML = rows.map((c) => {
    const cells = INDICATORS.map((ind) => '<td class="num">' + esc(formatValue(ind, c[ind.key])) + '</td>').join('');
    const checked = compareSet.has(c.slug) ? ' checked' : '';
    const disabled = !compareSet.has(c.slug) && compareSet.size >= 3 ? ' disabled' : '';
    return '<tr><td><label class="row-pick"><input type="checkbox" data-action="toggle-compare" data-slug="' +
      c.slug + '"' + checked + disabled + '> ' + countryLink(c) + '</label></td>' +
      '<td>' + esc(c.region) + '</td>' + cells + '</tr>';
  }).join('') || '<tr><td colspan="10">No country matches that search.</td></tr>';
}

// --- events (one delegated listener for every control) ----------------------

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;
  if (action === 'pick-indicator') {
    currentIndicator = el.dataset.key;
    route();
  } else if (action === 'sort') {
    const key = el.dataset.key;
    if (sortKey === key) sortDir = -sortDir;
    else { sortKey = key; sortDir = key === 'name' || key === 'region' ? 1 : -1; }
    route();
  } else if (action === 'clear-compare') {
    compareSet.clear();
    route();
  }
});

document.addEventListener('change', (e) => {
  const el = e.target.closest('[data-action="toggle-compare"]');
  if (!el) return;
  if (el.checked) compareSet.add(el.dataset.slug);
  else compareSet.delete(el.dataset.slug);
  route();
});

window.addEventListener('hashchange', route);
route();
