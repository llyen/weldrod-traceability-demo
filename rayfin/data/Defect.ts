import { entity, role, text, uuid, one } from '@microsoft/rayfin-core';
import { Inspection } from './Inspection.js';

@entity()
@role('authenticated', '*')
export class Defect {
  @uuid() id!: string;
  @one(() => Inspection) inspection!: Inspection;

  @text({ max: 40 }) code!: string;
  @text({ max: 20 }) severity!: string;
  @text({ max: 1000 }) description!: string;
  @text({ max: 500, optional: true }) photoRef?: string;
}
