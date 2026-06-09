import { entity, role, text, date, uuid } from '@microsoft/rayfin-core';

@entity()
@role('authenticated', '*')
export class Supplier {
  @uuid() id!: string;
  @text({ min: 1, max: 200 }) name!: string;
  @text({ max: 100 }) certificateNumber!: string;
  @text({ max: 80 }) country!: string;
  @text({ max: 200 }) contact!: string;
  @date() createdAt!: Date;
}
