import { entity, role, text, int, decimal, date, uuid, one } from '@microsoft/rayfin-core';
import { Supplier } from './Supplier.js';

@entity()
@role('authenticated', '*')
export class Batch {
  @uuid() id!: string;
  @one(() => Supplier) supplier!: Supplier;

  @text({ min: 1, max: 80 }) heatNumber!: string;
  @text({ max: 80 }) alloy!: string;
  @decimal({ precision: 6, scale: 2 }) diameterMm!: number;
  @decimal({ precision: 8, scale: 2 }) lengthMm!: number;
  @int() quantity!: number;
  @date() productionDate!: Date;
  @date() receivedAt!: Date;

  @text({ max: 30 }) status!: string;
  @text({ max: 500 }) atestRef!: string;
  @text({ max: 500 }) chemistryJson!: string;
  @text({ max: 500 }) mechanicalJson!: string;
  @text({ max: 1000, optional: true }) notes?: string;
}
