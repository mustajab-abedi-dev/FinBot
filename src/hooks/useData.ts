import { useState, useEffect, useCallback } from 'react';
import { db } from '../db/database';
import type { Transaction, Category, Instrument, UPIApp } from '../types';
import { v4 as uuid } from 'uuid';

// ========== useTransactions ==========
export function useTransactions() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    const txs = await db.transactions.orderBy('date').reverse().toArray();
    setTransactions(txs);
    setLoading(false);
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const addTransaction = async (tx: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>) => {
    const now = new Date().toISOString();
    const newTx: Transaction = {
      ...tx,
      id: uuid(),
      createdAt: now,
      updatedAt: now,
    };
    await db.transactions.add(newTx);

    // Update monthly instrument usage
    if (tx.instrumentId && tx.type === 'expense') {
      const month = tx.date.slice(0, 7);
      const existing = await db.monthlyUsage
        .where('[instrumentId+month]')
        .equals([tx.instrumentId, month])
        .first();
      if (existing) {
        await db.monthlyUsage.update(existing.id, {
          totalSpend: existing.totalSpend + tx.amount,
          totalReward: existing.totalReward + (tx.rewardEarned || 0),
        });
      } else {
        await db.monthlyUsage.add({
          id: uuid(),
          instrumentId: tx.instrumentId,
          month,
          totalSpend: tx.amount,
          totalReward: tx.rewardEarned || 0,
          categorySpend: { [tx.categoryId]: tx.amount },
        });
      }
    }

    await refresh();
    return newTx;
  };

  const deleteTransaction = async (id: string) => {
    await db.transactions.delete(id);
    await refresh();
  };

  return { transactions, loading, addTransaction, deleteTransaction, refresh };
}

// ========== useCategories ==========
export function useCategories() {
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    db.categories.toArray().then(setCategories);
  }, []);

  const getCategoryById = (id: string) => categories.find(c => c.id === id);

  return { categories, getCategoryById };
}

// ========== useInstruments ==========
export function useInstruments() {
  const [instruments, setInstruments] = useState<Instrument[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    const items = await db.instruments.toArray();
    setInstruments(items);
    setLoading(false);
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const toggleActive = async (id: string) => {
    const inst = await db.instruments.get(id);
    if (inst) {
      await db.instruments.update(id, { isActive: !inst.isActive });
      await refresh();
    }
  };

  const addInstrument = async (inst: Omit<Instrument, 'id' | 'createdAt' | 'updatedAt'>) => {
    const now = new Date().toISOString();
    await db.instruments.add({ ...inst, id: uuid(), createdAt: now, updatedAt: now });
    await refresh();
  };

  return { instruments, loading, toggleActive, addInstrument, refresh };
}

// ========== useUPIApps ==========
export function useUPIApps() {
  const [upiApps, setUPIApps] = useState<UPIApp[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    const apps = await db.upiApps.toArray();
    setUPIApps(apps);
    setLoading(false);
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const toggleActive = async (id: string) => {
    const app = await db.upiApps.get(id);
    if (app) {
      await db.upiApps.update(id, { isActive: !app.isActive });
      await refresh();
    }
  };

  return { upiApps, loading, toggleActive, refresh };
}

// ========== useAnalytics ==========
export function useAnalytics(transactions: Transaction[], categories: Category[]) {
  const currentMonth = new Date().toISOString().slice(0, 7);

  const monthlyTransactions = transactions.filter(
    t => t.date.startsWith(currentMonth) && t.type === 'expense'
  );

  const totalSpend = monthlyTransactions.reduce((sum, t) => sum + t.amount, 0);
  const totalRewards = monthlyTransactions.reduce((sum, t) => sum + (t.rewardEarned || 0), 0);
  const avgRewardRate = totalSpend > 0 ? (totalRewards / totalSpend) * 100 : 0;

  // Category breakdown
  const categoryBreakdown = categories
    .filter(c => !c.id.startsWith('income_'))
    .map(cat => {
      const catTxs = monthlyTransactions.filter(t => t.categoryId === cat.id);
      const amount = catTxs.reduce((sum, t) => sum + t.amount, 0);
      return {
        categoryId: cat.id,
        categoryName: cat.name,
        icon: cat.icon,
        amount,
        percentage: totalSpend > 0 ? (amount / totalSpend) * 100 : 0,
        transactionCount: catTxs.length,
      };
    })
    .filter(c => c.amount > 0)
    .sort((a, b) => b.amount - a.amount);

  // Top merchants
  const merchantMap = new Map<string, { total: number; count: number; lastDate: string }>();
  for (const tx of monthlyTransactions) {
    const name = tx.merchant || 'Unknown';
    const existing = merchantMap.get(name) || { total: 0, count: 0, lastDate: tx.date };
    existing.total += tx.amount;
    existing.count += 1;
    if (tx.date > existing.lastDate) existing.lastDate = tx.date;
    merchantMap.set(name, existing);
  }
  const topMerchants = Array.from(merchantMap.entries())
    .map(([merchant, data]) => ({
      merchant,
      totalAmount: data.total,
      transactionCount: data.count,
      lastDate: data.lastDate,
    }))
    .sort((a, b) => b.totalAmount - a.totalAmount)
    .slice(0, 10);

  // Weekly trend (last 8 weeks)
  const weeklyTrend: { period: string; amount: number; count: number }[] = [];
  for (let i = 7; i >= 0; i--) {
    const weekStart = new Date();
    weekStart.setDate(weekStart.getDate() - (i * 7 + 6));
    const weekEnd = new Date();
    weekEnd.setDate(weekEnd.getDate() - i * 7);
    const ws = weekStart.toISOString().slice(0, 10);
    const we = weekEnd.toISOString().slice(0, 10);
    const weekTxs = transactions.filter(t => t.type === 'expense' && t.date >= ws && t.date <= we);
    const amount = weekTxs.reduce((s, t) => s + t.amount, 0);
    weeklyTrend.push({
      period: `W${8 - i}`,
      amount,
      count: weekTxs.length,
    });
  }

  // Recurring transactions
  const recurring = transactions.filter(t => t.isRecurring);

  return {
    totalSpend,
    totalRewards,
    avgRewardRate,
    categoryBreakdown,
    topMerchants,
    weeklyTrend,
    recurring,
    transactionCount: monthlyTransactions.length,
  };
}
