import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/hooks/AuthContext';
import {
  getDashboardStats,
  isDatabaseEmpty,
  seedDemoData,
  wipeAllData,
  type DashboardStats,
} from '@/services/weldRodService';
import { BatchesTab } from './tabs/BatchesTab';
import { RodLookupTab } from './tabs/RodLookupTab';
import { InspectionsTab } from './tabs/InspectionsTab';

type Tab = 'dashboard' | 'batches' | 'rod' | 'inspections';

const TABS: { key: Tab; label: string; icon: string }[] = [
  { key: 'dashboard', label: 'Dashboard', icon: '📊' },
  { key: 'batches', label: 'Partie / Heat numbers', icon: '📦' },
  { key: 'rod', label: 'Skanuj pręt (QR)', icon: '🔍' },
  { key: 'inspections', label: 'Inspekcje', icon: '✅' },
];

export function HomePage() {
  const { user, signOut } = useAuth();
  const [tab, setTab] = useState<Tab>('dashboard');
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loadingStats, setLoadingStats] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [empty, setEmpty] = useState(false);

  const refreshStats = useCallback(async () => {
    setLoadingStats(true);
    try {
      const e = await isDatabaseEmpty();
      setEmpty(e);
      if (!e) {
        const s = await getDashboardStats();
        setStats(s);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingStats(false);
    }
  }, []);

  useEffect(() => {
    void refreshStats();
  }, [refreshStats]);

  const handleSeed = async () => {
    if (!user) return;
    setSeeding(true);
    try {
      const r = await seedDemoData(user);
      alert(
        `✅ Wygenerowano dane demo:\n${r.suppliers} dostawców, ${r.batches} partii, ${r.rods} prętów, ${r.inspections} inspekcji.`
      );
      await refreshStats();
    } catch (err) {
      alert('Błąd: ' + (err instanceof Error ? err.message : String(err)));
    } finally {
      setSeeding(false);
    }
  };

  const handleWipe = async () => {
    if (!confirm('Na pewno usunąć WSZYSTKIE dane (dostawcy, partie, pręty, inspekcje, wady)?')) return;
    setSeeding(true);
    try {
      await wipeAllData();
      await refreshStats();
      alert('🗑 Baza wyczyszczona.');
    } catch (err) {
      alert('Błąd: ' + (err instanceof Error ? err.message : String(err)));
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top bar */}
      <header className="sticky top-0 z-10 bg-white/90 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-orange-500 to-red-600 flex items-center justify-center text-white">⚡</div>
            <div>
              <h1 className="text-base font-bold text-slate-900 leading-tight">WeldRod Traceability</h1>
              <p className="text-xs text-slate-500 leading-tight">Kontrola partii prętów spawalniczych • EN ISO 3834</p>
            </div>
          </div>
          <div className="flex-1" />
          {empty ? null : (
            <button
              onClick={() => void handleWipe()}
              disabled={seeding}
              className="rounded-xl border border-red-200 bg-white px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
              title="Usuń wszystkie dane"
            >
              🗑 Wyczyść
            </button>
          )}
          <button
            onClick={() => void handleSeed()}
            disabled={seeding}
            className="rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-4 py-2 text-sm font-medium text-white shadow hover:brightness-110 disabled:opacity-50"
          >
            {seeding ? 'Pracuję...' : empty ? '🌱 Wygeneruj dane demo' : '➕ Dodaj więcej'}
          </button>
          <div className="text-right">
            <div className="text-xs text-slate-500">Zalogowany jako</div>
            <div className="text-sm font-medium text-slate-900">{user?.name}</div>
          </div>
          <button
            onClick={() => void signOut()}
            className="text-sm text-slate-600 hover:text-slate-900 px-3 py-2 rounded-lg hover:bg-slate-100"
          >
            Wyloguj
          </button>
        </div>
        {/* Tabs */}
        <div className="max-w-7xl mx-auto px-4">
          <nav className="flex gap-1 -mb-px">
            {TABS.map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                  tab === t.key
                    ? 'border-blue-600 text-blue-700'
                    : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
                }`}
              >
                <span className="mr-1">{t.icon}</span>
                {t.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6">
        {tab === 'dashboard' && (
          <DashboardView stats={stats} loading={loadingStats} empty={empty} />
        )}
        {tab === 'batches' && <BatchesTab onChange={() => void refreshStats()} />}
        {tab === 'rod' && <RodLookupTab onInspectionAdded={() => void refreshStats()} />}
        {tab === 'inspections' && <InspectionsTab />}
      </main>
    </div>
  );
}

function DashboardView({
  stats,
  loading,
  empty,
}: {
  stats: DashboardStats | null;
  loading: boolean;
  empty: boolean;
}) {
  if (loading) return <div className="text-slate-500">Ładowanie metryk...</div>;
  if (empty)
    return (
      <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-white p-12 text-center">
        <div className="text-5xl mb-3">📦</div>
        <h2 className="text-lg font-semibold text-slate-900">Pusta baza danych</h2>
        <p className="text-sm text-slate-500 mt-1">
          Kliknij <strong>Wygeneruj dane demo</strong> w prawym górnym rogu, aby utworzyć przykładowe partie, pręty i inspekcje.
        </p>
      </div>
    );
  if (!stats) return null;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Partie (heat)" value={stats.totalBatches} icon="📦" />
        <StatCard label="Pręty w obiegu" value={stats.totalRods} icon="⚡" />
        <StatCard label="Inspekcje (30 dni)" value={stats.inspectionsLast30} icon="✅" />
        <StatCard
          label="Pass rate"
          value={`${(stats.passRate * 100).toFixed(1)}%`}
          icon="📈"
          accent={stats.passRate >= 0.9 ? 'green' : stats.passRate >= 0.75 ? 'amber' : 'red'}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-3">Top kody wad</h3>
          {stats.topDefectCodes.length === 0 ? (
            <p className="text-sm text-slate-500">Brak wad — wszystko OK ✅</p>
          ) : (
            <ul className="space-y-2">
              {stats.topDefectCodes.map((d) => (
                <li key={d.code} className="flex items-center gap-3">
                  <span className="font-mono text-xs px-2 py-1 rounded bg-slate-100 text-slate-700">{d.code}</span>
                  <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-orange-400 to-red-500"
                      style={{ width: `${(d.count / stats.topDefectCodes[0].count) * 100}%` }}
                    />
                  </div>
                  <span className="text-sm font-medium text-slate-700 w-8 text-right">{d.count}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-3">Status partii</h3>
          {stats.quarantinedBatches > 0 ? (
            <div className="flex items-start gap-3 rounded-xl bg-amber-50 border border-amber-200 p-3">
              <span className="text-2xl">⚠️</span>
              <div>
                <p className="text-sm font-medium text-amber-900">
                  {stats.quarantinedBatches} {stats.quarantinedBatches === 1 ? 'partia w kwarantannie' : 'partii w kwarantannie'}
                </p>
                <p className="text-xs text-amber-700 mt-0.5">Sprawdź zakładkę Partie aby przejrzeć i zwolnić.</p>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3 rounded-xl bg-emerald-50 border border-emerald-200 p-3">
              <span className="text-2xl">✅</span>
              <p className="text-sm text-emerald-900">Brak partii w kwarantannie.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
  accent,
}: {
  label: string;
  value: number | string;
  icon: string;
  accent?: 'green' | 'amber' | 'red';
}) {
  const accentClass =
    accent === 'green' ? 'text-emerald-600'
    : accent === 'amber' ? 'text-amber-600'
    : accent === 'red' ? 'text-red-600'
    : 'text-slate-900';
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      <div className="flex items-center justify-between">
        <span className="text-xs text-slate-500">{label}</span>
        <span className="text-xl">{icon}</span>
      </div>
      <div className={`mt-2 text-2xl font-bold ${accentClass}`}>{value}</div>
    </div>
  );
}
