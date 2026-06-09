import { useEffect, useState } from 'react';
import { listRecentInspections, type InspectionRow } from '@/services/weldRodService';

export function InspectionsTab() {
  const [rows, setRows] = useState<InspectionRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void (async () => {
      try {
        setRows(await listRecentInspections(50));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <div className="text-slate-500">Ładowanie...</div>;
  if (!rows.length)
    return <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-500">Brak inspekcji.</div>;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 border-b border-slate-200">
          <tr className="text-left text-xs uppercase text-slate-500">
            <th className="px-4 py-3">Pręt</th>
            <th className="px-4 py-3">Typ</th>
            <th className="px-4 py-3">Wynik</th>
            <th className="px-4 py-3">Inspektor</th>
            <th className="px-4 py-3">Data</th>
            <th className="px-4 py-3">Notatki</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-b border-slate-100 hover:bg-slate-50">
              <td className="px-4 py-3 font-mono text-xs text-slate-900">{r.serial ?? '—'}</td>
              <td className="px-4 py-3 text-xs uppercase text-slate-700">{r.inspectionType}</td>
              <td className="px-4 py-3">
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium ${
                  r.result === 'pass' ? 'bg-emerald-100 text-emerald-700' :
                  r.result === 'conditional' ? 'bg-amber-100 text-amber-700' :
                  'bg-red-100 text-red-700'
                }`}>
                  {r.result === 'pass' ? '✅' : r.result === 'conditional' ? '⚠️' : '❌'} {r.result}
                </span>
              </td>
              <td className="px-4 py-3 text-slate-700">{r.inspectorName}</td>
              <td className="px-4 py-3 text-xs text-slate-500">{r.inspectedAt.toLocaleString('pl-PL')}</td>
              <td className="px-4 py-3 text-xs text-slate-600 max-w-xs truncate">{r.notes ?? '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
