// main.js — the hash router that ties VietStat together.
//
// Each section lives at its own hash route (#/population, #/economy, …), so
// every page of the site is reached by a link and can be bookmarked. On a
// route change the matching view from views.js is rendered into <main>, its
// mount function (if it has controls) is wired up, the nav tab is marked
// (with aria-current for assistive technology), the page title and meta
// description are updated, and the page scrolls back to the top.
//
// Rendering is wrapped in an error boundary: if a view ever throws, the
// reader gets a friendly recovery panel instead of a blank page, and the
// error is logged to the console for whoever maintains the site.

import {
  overviewView,
  populationView,
  economyView,
  regionsView,
  mountRegions,
  trendsView,
  mountTrends,
  compareView,
  mountCompare,
  sourcesView,
  mountSources,
} from './views.js';

const ROUTES = {
  overview: {
    render: overviewView,
    mount: null,
    title: 'Overview',
    description:
      'VietStat overview: Vietnam\u2019s headline statistics — population, GDP, growth, urban share, life expectancy, literacy and trade, each credited to its source and year.',
  },
  population: {
    render: populationView,
    mount: null,
    title: 'Population',
    description:
      'Vietnam\u2019s population in numbers: 101.0 million people in 2024, the trend since 2010, the age structure and the urban\u2013rural split (GSO; World Bank).',
  },
  economy: {
    render: economyView,
    mount: null,
    title: 'Economy',
    description:
      'Vietnam\u2019s economy in 2024: GDP of US$476.3 billion, 7.09% real growth, goods trade and registered foreign direct investment (World Bank; GSO; Vietnam Customs).',
  },
  regions: {
    render: regionsView,
    mount: mountRegions,
    title: 'Regions',
    description:
      'Vietnam\u2019s ten most populous provinces grouped by region, in a sortable table — Ho Chi Minh City, Hanoi and the industrial provinces (GSO, 2024).',
  },
  trends: {
    render: trendsView,
    mount: mountTrends,
    title: 'Trends',
    description:
      'Fourteen years of Vietnamese population and GDP growth, 2010\u20132024, with the milestones along the way (World Bank; GSO).',
  },
  compare: {
    render: compareView,
    mount: mountCompare,
    title: 'Compare',
    description:
      'GDP per capita across ASEAN in 2024: Vietnam at US$4,717 set against Singapore, Malaysia, Thailand, Indonesia and its other neighbours (World Bank).',
  },
  sources: {
    render: sourcesView,
    mount: mountSources,
    title: 'Sources',
    description:
      'VietStat sources and method: the General Statistics Office of Vietnam, the World Bank and Vietnam Customs — and how to read the figures.',
  },
};

const app = document.getElementById('main-content');
const tabs = document.getElementById('tabs');
const metaDescription = document.querySelector('meta[name="description"]');

function currentRoute() {
  const name = window.location.hash.replace(/^#\/?/, '').split('?')[0];
  return Object.hasOwn(ROUTES, name) ? name : 'overview';
}

// The recovery panel shown when a view fails to render or mount.
function errorView(routeName) {
  return `
  <section class="panel error-panel" role="alert">
    <h2>Something went wrong</h2>
    <p>VietStat could not draw the ${routeName} section. The figures themselves are safe — this is a display problem, not a data problem.</p>
    <p class="actions">
      <a class="btn" href="#/overview">Back to the overview</a>
      <button type="button" class="btn" id="error-reload">Reload the page</button>
    </p>
  </section>`;
}

function show() {
  const raw = window.location.hash.replace(/^#\/?/, '').split('?')[0];
  if (raw && !Object.hasOwn(ROUTES, raw)) {
    window.history.replaceState(null, '', '#/overview');
  }
  const name = currentRoute();
  const route = ROUTES[name];
  try {
    app.innerHTML = route.render();
    if (route.mount) route.mount(app);
  } catch (err) {
    console.error(`VietStat: failed to render the ${name} section`, err);
    app.innerHTML = errorView(name);
    const reload = app.querySelector('#error-reload');
    if (reload) reload.addEventListener('click', () => window.location.reload());
  }
  tabs.querySelectorAll('a[data-route]').forEach((a) => {
    const active = a.dataset.route === name;
    a.classList.toggle('on', active);
    if (active) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  document.title = `VietStat — ${route.title}`;
  if (metaDescription) metaDescription.setAttribute('content', route.description);
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', show);
show();
