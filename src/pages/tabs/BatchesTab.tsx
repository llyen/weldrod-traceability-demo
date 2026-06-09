import { useEffect, useState } from 'react';
import {
  listBatches,
  listRodsForBatch,
  setBatchStatus,
  type BatchWithSupplier,
  type RodWithBatch,
} from '@/services/weldRodService';

const BATCH_STATUSES = ['received', 'released', 'quarantined', 'depleted'];

function statusBadge(status: string) {
  const map: Record<string, string> = {
    received: 'bg-blue-100 text-blue-700',
    released: 'bg-emerald-100 text-emerald-700',
    quarantined: 'bg-amber-100 text-amber-700',
    depleted: 'bg-slate-200 text-slate-600',
    in_stock: 'bg-emerald-100 text-emerald-700',
    in_use: 'bg-blue-100 text-blue-700',
    used: 'bg-slate-200 text-slate-600',
    scrapped: 'bg-red-100 text-red-700',
  };
  return `inline-block px-2 py-0.5 rounded-md text-xs font-medium ${map[status] ?? 'bg-slate-100 text-slate-600'}`;
}

export function BatchesTab({ onChange }: { onChange: () => void }) {
  const [batches, setBatches] = useState<BatchWithSupplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [rods, setRods] = useState<Record<string, RodWithBatch[]>>({});

  const reload = async () => {
    setLoading(true);
    try {
      setBatches(await listBatches());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void reload(); }, []);

  const toggle = async (id: string) => {
    if (expanded === id) {
      setExpanded(null);
      return;
    }
    setExpanded(id);
    if (!rods[id]) {
      const r = await listRodsForBatch(id);
      setRods((prev) => ({ ...prev, [id]: r }));
    }
  };

  const updateStatus = async (id: string, status: string) => {
    await setBatchStatus(id, status);
    await reload();
    onChange();
  };

  if (loading) return <div className="text-slate-500">Ładowanie partii...</div>;
  if (!batches.length)
    return <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-500">Brak partii.</div>;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 border-b border-slate-200">
          <tr className="text-left text-xs uppercase text-slate-500">
            <th className="px-4 py-3"></th>
            <th className="px-4 py-3">Heat #</th>
            <th className="px-4 py-3">Dostawca</th>
            <th className="px-4 py-3">Stop</th>
            <th className="px-4 py-3">Ø / dł.</th>
            <th className="px-4 py-3">Ilość</th>
            <th className="px-4 py-3">Otrzymano</th>
            <th className="px-4 py-3">Status</th>
          </tr>
        </thead>
        <tbody>
          {batches.map((b) => (
            <RowFragment
              key={b.id}
              batch={b}
              expanded={expanded === b.id}
              rods={rods[b.id]}
              onToggle={() => void toggle(b.id)}
              onStatusChange={(s) => void updateStatus(b.id, s)}
            />
          ))}
        </tbody>
      </table>
    </div>
  );

  function RowFragment({
    batch: b,
    expanded,
    rods,
    onToggle,
    onStatusChange,
  }: {
    batch: BatchWithSupplier;
    expanded: boolean;
    rods?: RodWithBatch[];
    onToggle: () => void;
    onStatusChange: (status: string) => void;
  }) {
    return (
      <>
        <tr
          className="border-b border-slate-100 hover:bg-slate-50 cursor-pointer"
          onClick={onToggle}
        >
          <td className="px-4 py-3 text-slate-400">{expanded ? '▾' : '▸'}</td>
          <td className="px-4 py-3 font-mono text-xs font-medium text-slate-900">{b.heatNumber}</td>
          <td className="px-4 py-3 text-slate-700">{b.supplierName}</td>
          <td className="px-4 py-3"><span className="font-mono text-xs">{b.alloy}</span></td>
          <td className="px-4 py-3 text-slate-600">⌀{b.diameterMm}mm / {b.lengthMm}mm</td>
          <td className="px-4 py-3 text-slate-700">{b.quantity}</td>
          <td className="px-4 py-3 text-slate-500 text-xs">{b.receivedAt.toLocaleDateString('pl-PL')}</td>
          <td className="px-4 py-3"><span className={statusBadge(b.status)}>{b.status}</span></td>
        </tr>
        {expanded && (
          <tr className="bg-slate-50/50">
            <td colSpan={8} className="px-6 py-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <h4 className="text-xs uppercase text-slate-500 mb-2">Atest 3.1</h4>
                  <p className="font-mono text-xs text-slate-700">{b.atestRef}</p>
                  <p className="text-xs text-slate-500 mt-1">Produkcja: {b.productionDate.toLocaleDateString('pl-PL')}</p>
                </div>
                <div>
                  <h4 className="text-xs uppercase text-slate-500 mb-2">Zmień status</h4>
                  <div className="flex flex-wrap gap-1">
                    {BATCH_STATUSES.map((s) => (
                      <button
                        key={s}
                        onClick={(e) => { e.stopPropagation(); onStatusChange(s); }}
                        disabled={s === b.status}
                        className={`text-xs px-2 py-1 rounded-md border ${
                          s === b.status
                            ? 'border-slate-300 text-slate-400 cursor-default'
                            : 'border-slate-300 hover:bg-white text-slate-700'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <h4 className="text-xs uppercase text-slate-500 mb-2">Pręty ({rods?.length ?? '...'})</h4>
                  {!rods ? (
                    <p className="text-xs text-slate-500">Ładowanie...</p>
                  ) : (
                    <div className="max-h-32 overflow-y-auto space-y-1">
                      {rods.map((r) => (
                        <div key={r.id} className="flex justify-between text-xs">
                          <span className="font-mono text-slate-700">{r.serial}</span>
                          <span className={statusBadge(r.status)}>{r.status}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </td>
          </tr>
        )}
      </>
    );
  }
}
