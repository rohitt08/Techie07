import { buildApiUrl } from './api';

const SESSION_VISIT_KEY = 't07_visit_counted_v1';
const LOCAL_VIEWS_KEY = 't07_local_views_v1';
const LOCAL_VISITS_KEY = 't07_local_visits_v1';
const BASE_VIEWS = 40;
const BASE_VISITS = 110;

interface StatsResponse {
  views?: number;
  visits?: number;
}

function formatStat(num: number): string {
  return Math.max(0, Math.floor(num)).toLocaleString('en-IN');
}

function readLocalNumber(key: string): number {
  try {
    const raw = window.localStorage.getItem(key);
    const parsed = raw ? Number(raw) : 0;
    return Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : 0;
  } catch {
    return 0;
  }
}

function writeLocalNumber(key: string, value: number): void {
  try {
    window.localStorage.setItem(key, String(Math.max(0, Math.floor(value))));
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

function setText(id: string, text: string): void {
  const el = document.getElementById(id);
  if (el) el.textContent = text;
}

function setStatWithLabel(countId: string, labelId: string, value: number, singular: string, plural: string): void {
  const safe = Math.max(0, Math.floor(value));
  setText(countId, formatStat(safe));
  setText(labelId, safe === 1 ? singular : plural);
}

function applyRemoteStats(data: StatsResponse | null): void {
  if (!data) return;
  if (typeof data.views === 'number' && Number.isFinite(data.views) && data.views >= 0) {
    const v = Math.floor(data.views);
    writeLocalNumber(LOCAL_VIEWS_KEY, v);
    setStatWithLabel('statViewsCount', 'statViewsLabel', BASE_VIEWS + v, 'view', 'views');
  }
  if (typeof data.visits === 'number' && Number.isFinite(data.visits) && data.visits >= 0) {
    const v = Math.floor(data.visits);
    writeLocalNumber(LOCAL_VISITS_KEY, v);
    setStatWithLabel('statVisitsCount', 'statVisitsLabel', BASE_VISITS + v, 'visit', 'visits');
  }
}

async function fetchRemoteStats(): Promise<StatsResponse | null> {
  if (typeof window.fetch !== 'function') return null;
  try {
    const res = await fetch(buildApiUrl('/api/stats'), { method: 'GET', cache: 'no-store' });
    if (!res.ok) return null;
    return (await res.json()) as StatsResponse;
  } catch {
    return null;
  }
}

async function incrementRemoteStat(metric: 'views' | 'visits'): Promise<StatsResponse | null> {
  if (typeof window.fetch !== 'function') return null;
  try {
    const res = await fetch(buildApiUrl('/api/stats'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ metric }),
      keepalive: true,
    });
    if (!res.ok) return null;
    return (await res.json()) as StatsResponse;
  } catch {
    return null;
  }
}

export function updateResourcesStat(count: number): void {
  setStatWithLabel('statResourcesCount', 'statResourcesLabel', count, 'resource', 'resources');
}

export function trackResourceView(): void {
  const nextLocal = readLocalNumber(LOCAL_VIEWS_KEY) + 1;
  writeLocalNumber(LOCAL_VIEWS_KEY, nextLocal);
  setStatWithLabel('statViewsCount', 'statViewsLabel', BASE_VIEWS + nextLocal, 'view', 'views');

  void incrementRemoteStat('views').then(applyRemoteStats);
}

export function initSiteStats(initialResourcesCount: number): void {
  updateResourcesStat(initialResourcesCount);

  const localViews = readLocalNumber(LOCAL_VIEWS_KEY);
  const localVisits = readLocalNumber(LOCAL_VISITS_KEY);
  setStatWithLabel('statViewsCount', 'statViewsLabel', BASE_VIEWS + localViews, 'view', 'views');
  setStatWithLabel('statVisitsCount', 'statVisitsLabel', BASE_VISITS + localVisits, 'visit', 'visits');

  void fetchRemoteStats().then(applyRemoteStats);

  let alreadyCounted = false;
  try {
    alreadyCounted = window.sessionStorage.getItem(SESSION_VISIT_KEY) === '1';
  } catch {
    alreadyCounted = false;
  }

  // Count a visit after the user stays on the site for 1 second (once per session)
  if (!alreadyCounted) {
    window.setTimeout(() => {
      try {
        window.sessionStorage.setItem(SESSION_VISIT_KEY, '1');
      } catch {
        // Ignore storage errors
      }
      const nextLocal = readLocalNumber(LOCAL_VISITS_KEY) + 1;
      writeLocalNumber(LOCAL_VISITS_KEY, nextLocal);
      setStatWithLabel('statVisitsCount', 'statVisitsLabel', BASE_VISITS + nextLocal, 'visit', 'visits');

      void incrementRemoteStat('visits').then(applyRemoteStats);
    }, 1000);
  }

  // Track every click on Open PDF or Download buttons
  document.addEventListener('click', (ev) => {
    const target = ev.target as HTMLElement | null;
    if (!target) return;
    if (target.closest('[data-track-view="1"], [data-grid-action="download"], [data-action="download"]')) {
      trackResourceView();
    }
  });
}
