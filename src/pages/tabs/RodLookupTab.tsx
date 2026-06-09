import { useState } from 'react';
import { useAuth } from '@/hooks/AuthContext';
import {
  createInspection,
  findRodBySerial,
  listInspectionsForRod,
  listDefectsForInspection,
  type RodWithBatch,
  type InspectionRow,
} from '@/services/weldRodService';

const DEFECT_CODES = ['PORE', 'CRACK', 'COATING', 'BEND', 'LENGTH', 'DIAMETER', 'CORROSION'];

interface InspectionWithDefects extends InspectionRow {
  defects?: { id: string; code: string; severity: string; description: string }[];
}

export function RodLookupTab({ onInspectionAdded }: { onInspectionAdded: () => void }) {
  const { user } = useAuth();
  const [serial, setSerial] = useState('');
  const [rod, setRod] = useState<RodWithBatch | null>(null);
  const [history, setHistory] = useState<InspectionWithDefects[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const handleScan = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!serial.trim()) return;
    setLoading(true);
    setError(null);
    setRod(null);
    setHistory([]);
    try {
      const found = await findRodBySerial(serial.trim());
      if (!found) {
        setError(`Nie znaleziono pręta o numerze "${serial}".`);
        return;
      }
      setRod(found);
      const insp = await listInspectionsForRod(found.id);
      const withDefects = await Promise.all(
        insp.map(async (i): Promise<InspectionWithDefects> => {
          if (i.result === 'pass') return i;
          const defs = await listDefectsForInspection(i.id);
          return { ...i, defects: defs as InspectionWithDefects['defects'] };
        })
      );
      setHistory(withDefects);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <form onSubmit={(e) => void handleScan(e)} className="rounded-2xl border border-slate-200 bg-white p-5">
        <label className="block text-sm font-medium text-slate-700 mb-2">
          🔍 Numer seryjny pręta (skanuj QR/DataMatrix lub wpisz ręcznie)
        </label>
        <div className="flex gap-2">
          <input
            value={serial}
            onChange={(e) => setSerial(e.target.value)}
            autoFocus
            placeholder="np. WR-A1B2-001"
            className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-3 font-mono text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
          <button
            type="submit"
            disabled={loading || !serial.trim()}
            className="rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-3 text-sm font-medium text-white shadow hover:brightness-110 disabled:opacity-50"
          >
            {loading ? 'Szukam...' : 'Sprawdź'}
          </button>
        </div>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      </form>

      {rod && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="font-mono text-lg font-semibold text-slate-900">{rod.serial}</h3>
              <div className="mt-1 flex flex-wrap gap-3 text-sm text-slate-600">
                <span>Heat: <span className="font-mono">{rod.heatNumber}</span></span>
                <span>Stop: <span className="font-mono">{rod.alloy}</span></span>
                <span>Lokalizacja: {rod.location}</span>
              </div>
            </div>
            <div className="text-right">
              <span className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${
                rod.status === 'in_stock' ? 'bg-emerald-100 text-emerald-700' :
                rod.status === 'in_use' ? 'bg-blue-100 text-blue-700' :
                rod.status === 'quarantined' ? 'bg-amber-100 text-amber-700' :
                rod.status === 'scrapped' ? 'bg-red-100 text-red-700' :
                'bg-slate-100 text-slate-600'
              }`}>{rod.status}</span>
            </div>
          </div>
          <div className="mt-4 flex gap-2">
            <button
              onClick={() => setShowForm((s) => !s)}
              className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              {showForm ? 'Anuluj' : '+ Nowa inspekcja'}
            </button>
          </div>
          {showForm && user && (
            <NewInspectionForm
              rod={rod}
              onCreated={async () => {
                setShowForm(false);
                await handleScan();
                onInspectionAdded();
              }}
            />
          )}
        </div>
      )}

      {rod && history.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-3">Historia inspekcji ({history.length})</h3>
          <ul className="divide-y divide-slate-100">
            {history.map((h) => (
              <li key={h.id} className="py-3">
                <div className="flex items-center gap-3">
                  <span className={`inline-block w-2 h-2 rounded-full ${
                    h.result === 'pass' ? 'bg-emerald-500' :
                    h.result === 'conditional' ? 'bg-amber-500' : 'bg-red-500'
                  }`} />
                  <span className="text-xs uppercase font-medium text-slate-700">{h.inspectionType}</span>
                  <span className="text-sm text-slate-900">{h.result}</span>
                  <span className="flex-1" />
                  <span className="text-xs text-slate-500">{h.inspectorName} • {h.inspectedAt.toLocaleString('pl-PL')}</span>
                </div>
                {h.notes && <p className="text-xs text-slate-600 mt-1 ml-5">{h.notes}</p>}
                {h.defects && h.defects.length > 0 && (
                  <div className="mt-2 ml-5 space-y-1">
                    {h.defects.map((d) => (
                      <div key={d.id} className="text-xs flex gap-2">
                        <span className="font-mono px-2 py-0.5 rounded bg-red-50 text-red-700">{d.code}</span>
                        <span className="text-slate-600">[{d.severity}] {d.description}</span>
                      </div>
                    ))}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function NewInspectionForm({
  rod,
  onCreated,
}: {
  rod: RodWithBatch;
  onCreated: () => void | Promise<void>;
}) {
  const { user } = useAuth();
  const [type, setType] = useState('visual');
  const [result, setResult] = useState<'pass' | 'conditional' | 'fail'>('pass');
  const [notes, setNotes] = useState('');
  const [defects, setDefects] = useState<{ code: string; severity: string; description: string }[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const addDefect = () => setDefects([...defects, { code: 'PORE', severity: 'minor', description: '' }]);
  const removeDefect = (i: number) => setDefects(defects.filter((_, idx) => idx !== i));
  const updateDefect = (i: number, patch: Partial<{ code: string; severity: string; description: string }>) =>
    setDefects(defects.map((d, idx) => (idx === i ? { ...d, ...patch } : d)));

  const submit = async () => {
    if (!user) return;
    setSubmitting(true);
    try {
      await createInspection(user, {
        rod_id: rod.id,
        inspectionType: type,
        result,
        notes: notes || undefined,
        defects: result !== 'pass' ? defects : undefined,
      });
      await onCreated();
    } catch (err) {
      alert('Błąd: ' + (err instanceof Error ? err.message : String(err)));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs uppercase text-slate-500 mb-1">Typ kontroli</label>
          <select value={type} onChange={(e) => setType(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
            <option value="visual">Wizualna</option>
            <option value="dimensional">Wymiarowa</option>
            <option value="chemical">Chemiczna</option>
            <option value="mechanical">Mechaniczna</option>
          </select>
        </div>
        <div>
          <label className="block text-xs uppercase text-slate-500 mb-1">Wynik</label>
          <div className="flex gap-2">
            {(['pass', 'conditional', 'fail'] as const).map((r) => (
              <button
                key={r} type="button" onClick={() => setResult(r)}
                className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium border ${
                  result === r
                    ? r === 'pass' ? 'bg-emerald-600 text-white border-emerald-600'
                    : r === 'conditional' ? 'bg-amber-500 text-white border-amber-500'
                    : 'bg-red-600 text-white border-red-600'
                    : 'bg-white text-slate-700 border-slate-300'
                }`}
              >
                {r === 'pass' ? '✅ Pass' : r === 'conditional' ? '⚠️ Conditional' : '❌ Fail'}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div>
        <label className="block text-xs uppercase text-slate-500 mb-1">Notatki</label>
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm" placeholder="Opcjonalne uwagi..." />
      </div>

      {result !== 'pass' && (
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs uppercase text-slate-500">Wykryte wady</label>
            <button type="button" onClick={addDefect} className="text-xs text-blue-600 hover:underline">+ dodaj wadę</button>
          </div>
          <div className="space-y-2">
            {defects.map((d, i) => (
              <div key={i} className="flex gap-2">
                <select value={d.code} onChange={(e) => updateDefect(i, { code: e.target.value })} className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-mono">
                  {DEFECT_CODES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <select value={d.severity} onChange={(e) => updateDefect(i, { severity: e.target.value })} className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs">
                  <option value="minor">minor</option>
                  <option value="major">major</option>
                  <option value="critical">critical</option>
                </select>
                <input value={d.description} onChange={(e) => updateDefect(i, { description: e.target.value })}
                  placeholder="Opis..." className="flex-1 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs" />
                <button type="button" onClick={() => removeDefect(i)} className="text-xs text-red-600 px-2">✕</button>
              </div>
            ))}
            {defects.length === 0 && <p className="text-xs text-slate-500">Brak wad — dodaj przynajmniej jedną dla wyniku ≠ pass.</p>}
          </div>
        </div>
      )}

      <button onClick={() => void submit()} disabled={submitting}
        className="w-full rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50">
        {submitting ? 'Zapisywanie...' : 'Zapisz inspekcję'}
      </button>
    </div>
  );
}
