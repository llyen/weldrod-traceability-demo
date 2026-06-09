import { entity, role, text, date, uuid, one } from '@microsoft/rayfin-core';
import { Rod } from './Rod.js';

@entity()
@role('authenticated', '*')
export class Inspection {
  @uuid() id!: string;
  @one(() => Rod) rod!: Rod;

  @text({ max: 40 }) inspectionType!: string;
  @text({ max: 20 }) result!: string;
  @text({ max: 200 }) inspectorName!: string;
  @text({ max: 200 }) user_id!: string;
  @text({ max: 2000, optional: true }) notes?: string;
  @date() inspectedAt!: Date;
}
