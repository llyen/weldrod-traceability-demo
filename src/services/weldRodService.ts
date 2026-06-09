import { getRayfinClient } from './rayfinClient';
import type { AuthUser } from './IAuthService';

const uuid = () => crypto.randomUUID();

export interface BatchWithSupplier {
  id: string;
  heatNumber: string;
  alloy: string;
  diameterMm: number;
  lengthMm: number;
  quantity: number;
  status: string;
  productionDate: Date;
  receivedAt: Date;
  atestRef: string;
  supplier_id: string;
  supplierName?: string;
}

export interface RodWithBatch {
  id: string;
  serial: string;
  status: string;
  location: string;
  batch_id: string;
  heatNumber?: string;
  alloy?: string;
}

export interface InspectionRow {
  id: string;
  rod_id: string;
  inspectionType: string;
  result: string;
  inspectorName: string;
  notes?: string;
  inspectedAt: Date;
  serial?: string;
}

interface BatchRow {
  id: string;
  heatNumber: string;
  alloy: string;
  diameterMm: number | string;
  lengthMm: number | string;
  quantity: number;
  status: string;
  productionDate: string | Date;
  receivedAt: string | Date;
  atestRef: string;
  supplier?: { id?: string; name?: string };
}

interface RodRow {
  id: string;
  serial: string;
  status: string;
  location: string;
  batch?: { id?: string; heatNumber?: string; alloy?: string };
}

interface InspectionRecord {
  id: string;
  inspectionType: string;
  result: string;
  inspectorName: string;
  notes?: string;
  inspectedAt: string | Date;
  rod?: { id?: string; serial?: string };
}

const toDate = (v: string | Date): Date => (v instanceof Date ? v : new Date(v));

// ---------------- Suppliers ----------------

export async function listSuppliers() {
  const c = getRayfinClient();
  return c.data.Supplier
    .select(['id', 'name', 'certificateNumber', 'country', 'contact'])
    .orderBy({ name: 'asc' })
    .execute();
}

// ---------------- Batches ----------------

export async function listBatches(): Promise<BatchWithSupplier[]> {
  const c = getRayfinClient();
  const rows = (await c.data.Batch
    .select([
      'id', 'heatNumber', 'alloy', 'diameterMm', 'lengthMm', 'quantity',
      'status', 'productionDate', 'receivedAt', 'atestRef',
      'supplier.id', 'supplier.name',
    ])
    .orderBy({ receivedAt: 'desc' })
    .execute()) as unknown as BatchRow[];

  return rows.map((r) => ({
    id: r.id,
    heatNumber: r.heatNumber,
    alloy: r.alloy,
    diameterMm: Number(r.diameterMm),
    lengthMm: Number(r.lengthMm),
    quantity: r.quantity,
    status: r.status,
    productionDate: toDate(r.productionDate),
    receivedAt: toDate(r.receivedAt),
    atestRef: r.atestRef,
    supplier_id: r.supplier?.id ?? '',
    supplierName: r.supplier?.name ?? '',
  }));
}

export async function setBatchStatus(batchId: string, status: string) {
  const c = getRayfinClient();
  await c.data.Batch.update({ id: batchId }, { status });
}

// ---------------- Rods ----------------

export async function listRodsForBatch(batchId: string): Promise<RodWithBatch[]> {
  const c = getRayfinClient();
  const rows = (await c.data.Rod
    .select(['id', 'serial', 'status', 'location', 'batch.id', 'batch.heatNumber', 'batch.alloy'])
    .where({ batch: { id: { eq: batchId } } })
    .orderBy({ serial: 'asc' })
    .execute()) as unknown as RodRow[];

  return rows.map((r) => ({
    id: r.id,
    serial: r.serial,
    status: r.status,
    location: r.location,
    batch_id: r.batch?.id ?? '',
    heatNumber: r.batch?.heatNumber,
    alloy: r.batch?.alloy,
  }));
}

export async function findRodBySerial(serial: string): Promise<RodWithBatch | null> {
  const c = getRayfinClient();
  const rows = (await c.data.Rod
    .select(['id', 'serial', 'status', 'location', 'batch.id', 'batch.heatNumber', 'batch.alloy'])
    .where({ serial: { eq: serial } })
    .execute()) as unknown as RodRow[];

  if (!rows.length) return null;
  const r = rows[0];
  return {
    id: r.id,
    serial: r.serial,
    status: r.status,
    location: r.location,
    batch_id: r.batch?.id ?? '',
    heatNumber: r.batch?.heatNumber,
    alloy: r.batch?.alloy,
  };
}

export async function setRodStatus(rodId: string, status: string, location?: string) {
  const c = getRayfinClient();
  const patch: Record<string, unknown> = { status, lastSeenAt: new Date() };
  if (location !== undefined) patch.location = location;
  await c.data.Rod.update({ id: rodId }, patch);
}

// ---------------- Inspections ----------------

export async function listInspectionsForRod(rodId: string): Promise<InspectionRow[]> {
  const c = getRayfinClient();
  const rows = (await c.data.Inspection
    .select(['id', 'rod.id', 'inspectionType', 'result', 'inspectorName', 'notes', 'inspectedAt'])
    .where({ rod: { id: { eq: rodId } } })
    .orderBy({ inspectedAt: 'desc' })
    .execute()) as unknown as InspectionRecord[];

  return rows.map((r) => ({
    id: r.id,
    rod_id: r.rod?.id ?? '',
    inspectionType: r.inspectionType,
    result: r.result,
    inspectorName: r.inspectorName,
    notes: r.notes,
    inspectedAt: toDate(r.inspectedAt),
  }));
}

export async function listRecentInspections(limit = 25): Promise<InspectionRow[]> {
  const c = getRayfinClient();
  const page = await c.data.Inspection
    .select(['id', 'rod.id', 'inspectionType', 'result', 'inspectorName', 'notes', 'inspectedAt', 'rod.serial'])
    .orderBy({ inspectedAt: 'desc' })
    .first(limit)
    .executePaginated();

  const rows = page.items as unknown as InspectionRecord[];
  return rows.map((r) => ({
    id: r.id,
    rod_id: r.rod?.id ?? '',
    inspectionType: r.inspectionType,
    result: r.result,
    inspectorName: r.inspectorName,
    notes: r.notes,
    inspectedAt: toDate(r.inspectedAt),
    serial: r.rod?.serial,
  }));
}

export interface NewInspectionInput {
  rod_id: string;
  inspectionType: string;
  result: string;
  notes?: string;
  defects?: { code: string; severity: string; description: string }[];
}

export async function createInspection(
  user: AuthUser,
  input: NewInspectionInput
) {
  const c = getRayfinClient();
  const inspectionId = uuid();
  await c.data.Inspection.create({
    id: inspectionId,
    rod: { id: input.rod_id },
    inspectionType: input.inspectionType,
    result: input.result,
    inspectorName: user.name,
    user_id: user.id,
    notes: input.notes ?? '',
    inspectedAt: new Date(),
  });

  for (const d of input.defects ?? []) {
    await c.data.Defect.create({
      id: uuid(),
      inspection: { id: inspectionId },
      code: d.code,
      severity: d.severity,
      description: d.description,
    });
  }

  const newStatus =
    input.result === 'fail' ? 'scrapped'
    : input.result === 'conditional' ? 'quarantined'
    : 'in_stock';
  await setRodStatus(input.rod_id, newStatus);

  return inspectionId;
}

// ---------------- Defects ----------------

export async function listDefectsForInspection(inspectionId: string) {
  const c = getRayfinClient();
  return c.data.Defect
    .select(['id', 'code', 'severity', 'description'])
    .where({ inspection: { id: { eq: inspectionId } } })
    .execute();
}

// ---------------- Stats ----------------

export interface DashboardStats {
  totalBatches: number;
  totalRods: number;
  inspectionsLast30: number;
  passRate: number;
  topDefectCodes: { code: string; count: number }[];
  quarantinedBatches: number;
}

export async function getDashboardStats(): Promise<DashboardStats> {
  const c = getRayfinClient();
  const [batches, rods, inspections, defects] = await Promise.all([
    c.data.Batch.select(['id', 'status']).execute(),
    c.data.Rod.select(['id']).execute(),
    c.data.Inspection.select(['id', 'result', 'inspectedAt']).execute(),
    c.data.Defect.select(['id', 'code']).execute(),
  ]);

  const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const recent = inspections.filter(
    (i) => toDate(i.inspectedAt as unknown as string | Date).getTime() >= cutoff
  );
  const passed = recent.filter((i) => i.result === 'pass').length;
  const passRate = recent.length ? passed / recent.length : 0;

  const counts = new Map<string, number>();
  for (const d of defects) {
    counts.set(d.code, (counts.get(d.code) ?? 0) + 1);
  }
  const topDefectCodes = [...counts.entries()]
    .map(([code, count]) => ({ code, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const quarantinedBatches = batches.filter((b) => b.status === 'quarantined').length;

  return {
    totalBatches: batches.length,
    totalRods: rods.length,
    inspectionsLast30: recent.length,
    passRate,
    topDefectCodes,
    quarantinedBatches,
  };
}

// ---------------- Seed ----------------

const SEED_SUPPLIERS = [
  { name: 'SupplierA Europe', certificateNumber: 'SA-EU-3.1-2024', country: 'PL', contact: 'contact@suppliera.example' },
  { name: 'SupplierB Polska', certificateNumber: 'SB-PL-2024-117', country: 'PL', contact: 'contact@supplierb.example' },
  { name: 'SupplierC Welding', certificateNumber: 'BW-AT-2024-44', country: 'AT', contact: 'contact@supplierc.example' },
];

const ALLOYS = ['ER70S-6', 'ER80S-G', 'E308L-16', 'E7018', 'ER316L'];
const LOCATIONS = ['Magazyn A-1', 'Magazyn A-2', 'Linia 1', 'Linia 2', 'Stanowisko Mig-3'];
const DEFECT_CODES = ['PORE', 'CRACK', 'COATING', 'BEND', 'LENGTH', 'DIAMETER', 'CORROSION'];

function rand<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export async function seedDemoData(user: AuthUser): Promise<{ suppliers: number; batches: number; rods: number; inspections: number }> {
  const c = getRayfinClient();

  const supplierIds: string[] = [];
  for (const s of SEED_SUPPLIERS) {
    const id = uuid();
    await c.data.Supplier.create({ id, ...s, createdAt: new Date() });
    supplierIds.push(id);
  }

  const batchIds: string[] = [];
  for (let i = 0; i < 8; i++) {
    const id = uuid();
    const supId = rand(supplierIds);
    const alloy = rand(ALLOYS);
    const diameter = rand([1.6, 2.0, 2.5, 3.2, 4.0]);
    const heat = `H-${2024}-${String(1000 + i).padStart(4, '0')}`;
    const prodDate = new Date(Date.now() - (60 + i * 5) * 24 * 60 * 60 * 1000);
    await c.data.Batch.create({
      id,
      supplier: { id: supId },
      heatNumber: heat,
      alloy,
      diameterMm: diameter,
      lengthMm: diameter < 2.5 ? 1000 : 350,
      quantity: 50 + Math.floor(Math.random() * 200),
      productionDate: prodDate,
      receivedAt: new Date(prodDate.getTime() + 14 * 24 * 60 * 60 * 1000),
      status: i === 1 ? 'quarantined' : i === 7 ? 'received' : 'released',
      atestRef: `ATEST-3.1/${heat}.pdf`,
      chemistryJson: JSON.stringify({ C: 0.08, Mn: 1.45, Si: 0.85, S: 0.012, P: 0.014 }),
      mechanicalJson: JSON.stringify({ Re: 420, Rm: 540, A5: 26 }),
      notes: '',
    });
    batchIds.push(id);
  }

  const rodIds: string[] = [];
  for (const bId of batchIds) {
    for (let r = 0; r < 10; r++) {
      const id = uuid();
      const serial = `WR-${bId.slice(0, 4).toUpperCase()}-${String(r + 1).padStart(3, '0')}`;
      await c.data.Rod.create({
        id,
        batch: { id: bId },
        serial,
        status: 'in_stock',
        location: rand(LOCATIONS),
        initialCondition: 'OK',
        createdAt: new Date(),
      });
      rodIds.push(id);
    }
  }

  let inspCount = 0;
  for (let i = 0; i < 35; i++) {
    const rodId = rand(rodIds);
    const result = Math.random() < 0.78 ? 'pass' : Math.random() < 0.6 ? 'conditional' : 'fail';
    const inspectionId = uuid();
    await c.data.Inspection.create({
      id: inspectionId,
      rod: { id: rodId },
      inspectionType: rand(['visual', 'dimensional', 'chemical']),
      result,
      inspectorName: user.name,
      user_id: user.id,
      notes: result === 'pass' ? 'OK — zgodne ze specyfikacją' : 'Wymaga ponownej oceny QA',
      inspectedAt: new Date(Date.now() - Math.floor(Math.random() * 25) * 24 * 60 * 60 * 1000),
    });

    if (result !== 'pass') {
      const defCount = result === 'fail' ? 2 : 1;
      for (let d = 0; d < defCount; d++) {
        await c.data.Defect.create({
          id: uuid(),
          inspection: { id: inspectionId },
          code: rand(DEFECT_CODES),
          severity: result === 'fail' ? rand(['major', 'critical']) : rand(['minor', 'major']),
          description: `Wykryto wadę typu ${rand(DEFECT_CODES)} w trakcie kontroli.`,
        });
      }
    }
    inspCount++;
  }

  return {
    suppliers: SEED_SUPPLIERS.length,
    batches: batchIds.length,
    rods: rodIds.length,
    inspections: inspCount,
  };
}

export async function isDatabaseEmpty(): Promise<boolean> {
  const c = getRayfinClient();
  const page = await c.data.Supplier.select(['id']).first(1).executePaginated();
  return page.items.length === 0;
}

// ---------------- Wipe ----------------

export async function wipeAllData(): Promise<void> {
  const c = getRayfinClient();
  // Delete in reverse dependency order
  const defects = await c.data.Defect.select(['id']).execute();
  for (const d of defects) await c.data.Defect.delete({ id: d.id });

  const inspections = await c.data.Inspection.select(['id']).execute();
  for (const i of inspections) await c.data.Inspection.delete({ id: i.id });

  const usages = await c.data.WeldUsage.select(['id']).execute();
  for (const u of usages) await c.data.WeldUsage.delete({ id: u.id });

  const rods = await c.data.Rod.select(['id']).execute();
  for (const r of rods) await c.data.Rod.delete({ id: r.id });

  const batches = await c.data.Batch.select(['id']).execute();
  for (const b of batches) await c.data.Batch.delete({ id: b.id });

  const suppliers = await c.data.Supplier.select(['id']).execute();
  for (const s of suppliers) await c.data.Supplier.delete({ id: s.id });
}
