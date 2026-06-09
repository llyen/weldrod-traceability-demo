import { entity, role, text, date, uuid, one } from '@microsoft/rayfin-core';
import { Rod } from './Rod.js';

@entity()
@role('authenticated', '*')
export class WeldUsage {
  @uuid() id!: string;
  @one(() => Rod) rod!: Rod;

  @text({ max: 80 }) jointId!: string;
  @text({ max: 200 }) operatorName!: string;
  @text({ max: 200 }) user_id!: string;
  @text({ max: 40 }) ndtResult!: string;
  @text({ max: 1000, optional: true }) notes?: string;
  @date() weldedAt!: Date;
}
