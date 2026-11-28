// main.js — the hash router that ties VietStat together.
//
// Each section lives at its own hash route (#/population, #/economy, …), so
// every page of the site is reached by a link and can be bookmarked. On a
// route change the matching view from views.js is rendered into <main>, its
// mount function (if it has controls) is wired up, the nav tab is marked,
// and the page scrolls back to the top.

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
} from './views.js';

const ROUTES = {
  overview: { render: overviewView, mount: null, title: 'Overview' },
  population: { render: populationView, mount: null, title: 'Population' },
  economy: { render: economyView, mount: null, title: 'Economy' },
  regions: { render: regionsView, mount: mountRegions, title: 'Regions' },
  trends: { render: trendsView, mount: mountTrends, title: 'Trends' },
  compare: { render: compareView, mount: mountCompare, title: 'Compare' },
  sources: { render: sourcesView, mount: null, title: 'Sources' },
};

const app = document.getElementById('app');
const tabs = document.getElementById('tabs');

function currentRoute() {
  const name = window.location.hash.replace(/^#\/?/, '').split('?')[0];
  return Object.hasOwn(ROUTES, name) ? name : 'overview';
}

function show() {
  const name = currentRoute();
  const route = ROUTES[name];
  app.innerHTML = route.render();
  if (route.mount) route.mount(app);
  tabs.querySelectorAll('a[data-route]').forEach((a) => {
    a.classList.toggle('on', a.dataset.route === name);
  });
  document.title = `VietStat — ${route.title}`;
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', show);
show();
