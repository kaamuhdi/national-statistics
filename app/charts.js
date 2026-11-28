// charts.js — number formatting and the site's bar charts.
// Charts are plain HTML and CSS (a row per country, a bar whose width is
// the value's share of the largest value), so they render with no library
// and no network request, and they look identical in screenshots.

// --- formatting -----------------------------------------------------------

function fmtInt(n) {
  return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function fmtCompact(n) {
  if (n >= 1e12) return '$' + (n / 1e12).toFixed(2) + 'T';
  if (n >= 1e9) return '$' + (n / 1e9).toFixed(1) + 'B';
  if (n >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
  return '$' + fmtInt(n);
}

function fmtSigned(n, decimals) {
  const sign = n > 0 ? '+' : '';
  return sign + n.toFixed(decimals) + '%';
}

// Format one value of an indicator the way the site shows it everywhere.
function formatValue(indicator, value) {
  switch (indicator.format) {
    case 'people':
      return fmtInt(value);
    case 'money':
      return indicator.key === 'gdp' ? fmtCompact(value) : '$' + fmtInt(value);
    case 'percent':
      // GDP growth and population growth are changes, so they carry a sign;
      // unemployment is a level, so it is shown bare (2.5%, not +2.5%).
      return indicator.key === 'unemployment' ? value.toFixed(1) + '%' : fmtSigned(value, 1);
    case 'years':
      return value.toFixed(1) + ' yrs';
    case 'area':
      return fmtInt(value) + ' km²';
    default:
      return String(value);
  }
}

// Short value for chart labels: population in millions/billions.
function formatShort(indicator, value) {
  if (indicator.key === 'population') {
    if (value >= 1e9) return (value / 1e9).toFixed(2) + 'B';
    return (value / 1e6).toFixed(1) + 'M';
  }
  return formatValue(indicator, value);
}

// --- bar charts ----------------------------------------------------------

// Escape text that came from our own data before it goes into HTML.
function esc(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// One horizontal bar chart: every country, sorted by the indicator,
// largest first. `highlight` is a slug whose row gets the accent colour
// (used on a country page to mark the country being viewed).
// `linkify` wraps each country name in a link to its detail page.
function barChart(indicator, highlight, linkify) {
  const rows = COUNTRIES.slice().sort((a, b) => b[indicator.key] - a[indicator.key]);
  const max = rows[0][indicator.key];
  const min = rows[rows.length - 1][indicator.key];
  const html = rows
    .map((c) => {
      const value = c[indicator.key];
      // For indicators that can go negative, bars start at the minimum
      // value so the ordering stays readable; otherwise they start at 0.
      const width = min < 0
        ? ((value - min) / (max - min)) * 100
        : (value / max) * 100;
      const name = linkify
        ? '<a href="#/country/' + c.slug + '">' + esc(c.name) + '</a>'
        : esc(c.name);
      const cls = c.slug === highlight ? 'bar-row is-highlight' : 'bar-row';
      return (
        '<div class="' + cls + '">' +
        '<span class="bar-name">' + name + '</span>' +
        '<span class="bar-track"><span class="bar-fill" style="width:' +
        Math.max(width, 1.5).toFixed(1) + '%"></span></span>' +
        '<span class="bar-value">' + esc(formatShort(indicator, value)) + '</span>' +
        '</div>'
      );
    })
    .join('');
  return '<div class="bar-chart" role="img" aria-label="Bar chart of ' +
    esc(indicator.label) + ' for eight countries">' + html + '</div>';
}

// Small stat card used on a country page: label, big value, unit, year.
function statCard(indicator, value, year) {
  return (
    '<div class="stat-card">' +
    '<div class="stat-label">' + esc(indicator.label) + '</div>' +
    '<div class="stat-value">' + esc(formatValue(indicator, value)) + '</div>' +
    '<div class="stat-unit">' + esc(indicator.unit) + ' · ' + year + '</div>' +
    '</div>'
  );
}
