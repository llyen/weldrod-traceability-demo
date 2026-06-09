import { entity, role, text, date, uuid, one } from '@microsoft/rayfin-core';
import { Batch } from './Batch.js';

@entity()
@role('authenticated', '*')
export class Rod {
  @uuid() id!: string;
  @one(() => Batch) batch!: Batch;

  @text({ min: 1, max: 80 }) serial!: string;
  @text({ max: 30 }) status!: string;
  @text({ max: 120 }) location!: string;
  @text({ max: 80 }) initialCondition!: string;
  @date() createdAt!: Date;
  @date({ optional: true }) lastSeenAt?: Date;
}
