import { Supplier } from './Supplier.js';
import { Batch } from './Batch.js';
import { Rod } from './Rod.js';
import { Inspection } from './Inspection.js';
import { Defect } from './Defect.js';
import { WeldUsage } from './WeldUsage.js';

export type WeldRodAppSchema = {
  Supplier: Supplier;
  Batch: Batch;
  Rod: Rod;
  Inspection: Inspection;
  Defect: Defect;
  WeldUsage: WeldUsage;
};

export const schema = [Supplier, Batch, Rod, Inspection, Defect, WeldUsage];
