import Dexie, { type Table } from 'dexie';
import type {
  Transaction,
  Instrument,
  UPIApp,
  RewardRule,
  Category,
  MonthlyInstrumentUsage,
  AuditLogEntry,
} from '../types';

export class FinBotDB extends Dexie {
  transactions!: Table<Transaction, string>;
  instruments!: Table<Instrument, string>;
  upiApps!: Table<UPIApp, string>;
  rewardRules!: Table<RewardRule, string>;
  categories!: Table<Category, string>;
  monthlyUsage!: Table<MonthlyInstrumentUsage, string>;
  auditLog!: Table<AuditLogEntry, string>;

  constructor() {
    super('FinBotDB');

    this.version(1).stores({
      transactions: 'id, date, categoryId, instrumentId, upiAppId, type, merchant',
      instruments: 'id, type, issuer, isActive',
      upiApps: 'id, isActive',
      rewardRules: 'id, sourceType, sourceId, categoryId, priority',
      categories: 'id, name, parentId',
      monthlyUsage: 'id, instrumentId, month, [instrumentId+month]',
      auditLog: 'id, timestamp, actionType',
    });
  }
}

export const db = new FinBotDB();
