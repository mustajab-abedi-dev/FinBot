/**
 * FinBot Rules Engine — Deterministic Reward Calculator
 *
 * Given a payment context (merchant, category, amount, mode) and the user's
 * instruments/UPI apps, this engine computes the effective reward for every
 * possible combination by matching against the reward rules database.
 */
import { db } from '../db/database';
import type {
  PaymentContext,
  RecommendationCombo,
  Recommendation,
  RewardRule,
  Instrument,
  UPIApp,
  MonthlyInstrumentUsage,
} from '../types';

// ========== Helper: current month string ==========
function currentMonth(): string {
  return new Date().toISOString().slice(0, 7);
}

// ========== Helper: match merchant pattern ==========
function matchesMerchant(pattern: string | undefined, merchant: string | undefined): boolean {
  if (!pattern) return true; // no pattern = matches all
  if (!merchant) return false;
  try {
    return new RegExp(pattern, 'i').test(merchant);
  } catch {
    return merchant.toLowerCase().includes(pattern.toLowerCase());
  }
}

// ========== Core: find matching rules for a source ==========
function findMatchingRules(
  rules: RewardRule[],
  sourceId: string,
  categoryId: string,
  merchant?: string,
  paymentRail?: string,
  paymentMode?: string,
): RewardRule[] {
  return rules
    .filter(r => {
      if (r.sourceId !== sourceId) return false;
      // Category match: rule applies to all (null) or specific category
      if (r.categoryId && r.categoryId !== categoryId) return false;
      // Merchant pattern
      if (!matchesMerchant(r.merchantPattern, merchant)) return false;
      // Payment rail
      if (r.paymentRail && r.paymentRail !== paymentRail) return false;
      // Payment mode
      if (r.paymentMode && r.paymentMode !== paymentMode) return false;
      // Validity
      if (r.validUntil && new Date(r.validUntil) < new Date()) return false;
      if (r.validFrom && new Date(r.validFrom) > new Date()) return false;
      return true;
    })
    .sort((a, b) => b.priority - a.priority); // highest priority first
}

// ========== Core: calculate reward for one combo ==========
function calculateReward(
  matchedRules: RewardRule[],
  amount: number,
  monthlyUsage: MonthlyInstrumentUsage | undefined,
): { effectiveRate: number; estimatedReward: number; matchedRule: RewardRule | undefined; capInfo: RecommendationCombo['capInfo'] } {
  if (matchedRules.length === 0) {
    return {
      effectiveRate: 0,
      estimatedReward: 0,
      matchedRule: undefined,
      capInfo: { monthlyCapUsed: 0, monthlyCap: 0, remainingCap: 0 },
    };
  }

  // Check for exclusions first (highest priority)
  const exclusion = matchedRules.find(r => r.isExcluded);
  if (exclusion) {
    return {
      effectiveRate: 0,
      estimatedReward: 0,
      matchedRule: exclusion,
      capInfo: { monthlyCapUsed: 0, monthlyCap: 0, remainingCap: 0 },
    };
  }

  // Use the highest-priority non-excluded rule
  const bestRule = matchedRules.find(r => !r.isExcluded);
  if (!bestRule) {
    return {
      effectiveRate: 0,
      estimatedReward: 0,
      matchedRule: undefined,
      capInfo: { monthlyCapUsed: 0, monthlyCap: 0, remainingCap: 0 },
    };
  }

  // Calculate raw reward
  const rawRewardRate = bestRule.rewardRate; // percentage
  const effectiveRatePerRupee = (rawRewardRate / 100) * bestRule.pointValue;
  let rawReward = amount * effectiveRatePerRupee;

  // Apply monthly cap
  const monthlyCapUsed = monthlyUsage?.totalReward ?? 0;
  const monthlyCap = bestRule.monthlyCap ?? Infinity;
  const remainingCap = Math.max(0, monthlyCap - monthlyCapUsed);

  if (bestRule.monthlyCap && rawReward > remainingCap) {
    rawReward = remainingCap;
  }

  const effectiveRate = amount > 0 ? (rawReward / amount) * 100 : 0;

  return {
    effectiveRate,
    estimatedReward: Math.round(rawReward * 100) / 100,
    matchedRule: bestRule,
    capInfo: {
      monthlyCapUsed: Math.round(monthlyCapUsed * 100) / 100,
      monthlyCap: monthlyCap === Infinity ? 0 : monthlyCap,
      remainingCap: Math.round(remainingCap * 100) / 100,
    },
  };
}

// ========== Main: get recommendation ==========
export async function getRecommendation(context: PaymentContext): Promise<Recommendation> {
  const { categoryId, amount, paymentMode, merchant } = context;

  // 1. Fetch all active instruments and UPI apps
  const activeInstruments = await db.instruments.where('isActive').equals(1).toArray();
  const activeUpiApps = await db.upiApps.where('isActive').equals(1).toArray();
  const allRules = await db.rewardRules.toArray();
  const month = currentMonth();

  // 2. Fetch monthly usage for all instruments
  const usageRecords = await db.monthlyUsage.where('month').equals(month).toArray();
  const usageMap = new Map<string, MonthlyInstrumentUsage>();
  for (const u of usageRecords) {
    usageMap.set(u.instrumentId, u);
  }

  // 3. Generate all possible combos
  const combos: RecommendationCombo[] = [];

  for (const instrument of activeInstruments) {
    // Determine possible payment rails for this instrument
    const possibleRails: string[] = [];
    if (instrument.type === 'credit_card' && instrument.network === 'RuPay') {
      possibleRails.push('UPI', 'card_online', 'card_swipe');
    } else if (instrument.type === 'credit_card') {
      possibleRails.push('card_online', 'card_swipe');
    } else if (instrument.type === 'debit_card') {
      possibleRails.push('UPI', 'card_online', 'card_swipe');
    } else if (instrument.type === 'bank_account') {
      possibleRails.push('UPI', 'netbanking', 'neft_imps');
    }

    for (const rail of possibleRails) {
      if (rail === 'UPI') {
        // For UPI, pair with each active UPI app
        for (const upiApp of activeUpiApps) {
          const rules = findMatchingRules(allRules, instrument.id, categoryId, merchant, rail, paymentMode);
          const { effectiveRate, estimatedReward, matchedRule, capInfo } = calculateReward(
            rules, amount, usageMap.get(instrument.id)
          );

          const warnings: string[] = [];
          if (upiApp.riskTier === 'new_fintech') warnings.push('⚠️ Newer fintech app — check T&Cs');
          if (upiApp.riskTier === 'growing') warnings.push('💡 Growing app — generally reliable');
          if (capInfo.monthlyCap > 0 && capInfo.remainingCap < estimatedReward * 0.5) {
            warnings.push('⚡ Nearing monthly reward cap');
          }
          if (instrument.type === 'credit_card' && instrument.creditLimit) {
            const usage = usageMap.get(instrument.id);
            const util = ((usage?.totalSpend ?? 0) + amount) / instrument.creditLimit;
            if (util > 0.3) warnings.push('⚠️ Credit utilization would exceed 30%');
          }

          combos.push({
            upiApp,
            instrument,
            effectiveRate,
            estimatedReward,
            rewardType: matchedRule?.rewardType ?? 'cashback',
            capInfo,
            matchedRule,
            warnings,
          });
        }
      } else {
        // Direct card usage (no UPI app)
        const rules = findMatchingRules(allRules, instrument.id, categoryId, merchant, rail, paymentMode);
        const { effectiveRate, estimatedReward, matchedRule, capInfo } = calculateReward(
          rules, amount, usageMap.get(instrument.id)
        );

        const warnings: string[] = [];
        if (instrument.type === 'credit_card' && instrument.creditLimit) {
          const usage = usageMap.get(instrument.id);
          const util = ((usage?.totalSpend ?? 0) + amount) / instrument.creditLimit;
          if (util > 0.3) warnings.push('⚠️ Credit utilization would exceed 30%');
        }

        combos.push({
          instrument,
          effectiveRate,
          estimatedReward,
          rewardType: matchedRule?.rewardType ?? 'cashback',
          capInfo,
          matchedRule,
          warnings,
        });
      }
    }
  }

  // 4. Sort by effective reward rate (highest first), then by fewer warnings
  combos.sort((a, b) => {
    if (b.effectiveRate !== a.effectiveRate) return b.effectiveRate - a.effectiveRate;
    return a.warnings.length - b.warnings.length;
  });

  // 5. Pick top recommendation and alternatives
  const primary = combos[0] ?? createFallbackCombo(activeInstruments[0]);
  const alternatives = combos.slice(1, 4);

  // 6. Generate explanation
  const explanation = generateExplanation(primary, alternatives, context);

  return {
    primary,
    alternatives,
    explanation,
    disclaimer: 'Estimates based on public reward structures. Always verify with your bank. Actual rewards may vary based on T&Cs.',
  };
}

// ========== Template-based Explanation Generator ==========

function generateExplanation(
  primary: RecommendationCombo,
  alternatives: RecommendationCombo[],
  context: PaymentContext,
): string {
  const parts: string[] = [];

  const appName = primary.upiApp?.name ?? 'direct card payment';
  const cardName = primary.instrument.name;

  if (primary.effectiveRate > 0) {
    parts.push(
      `**${appName} + ${cardName}** gives you the best return for this ₹${context.amount.toLocaleString('en-IN')} payment.`
    );

    if (primary.matchedRule?.notes) {
      parts.push(`→ ${primary.matchedRule.notes}`);
    }

    parts.push(
      `Estimated reward: ₹${primary.estimatedReward.toFixed(2)} (${primary.effectiveRate.toFixed(1)}% effective rate)`
    );

    if (primary.capInfo.monthlyCap > 0) {
      parts.push(
        `Monthly cap status: ₹${primary.capInfo.monthlyCapUsed.toFixed(0)} of ₹${primary.capInfo.monthlyCap.toFixed(0)} used`
      );
    }
  } else {
    parts.push(
      `No significant rewards available for this payment. Using **${cardName}** via **${appName}** is your most convenient option.`
    );
    if (primary.matchedRule?.isExcluded) {
      parts.push(`Note: ${primary.matchedRule.exclusionNote ?? 'This category is excluded from rewards.'}`);
    }
  }

  if (alternatives.length > 0 && alternatives[0].effectiveRate > 0) {
    const alt = alternatives[0];
    const altApp = alt.upiApp?.name ?? 'direct';
    const diff = primary.effectiveRate - alt.effectiveRate;
    if (diff > 0) {
      parts.push(
        `Next best: ${altApp} + ${alt.instrument.name} at ${alt.effectiveRate.toFixed(1)}% (₹${(primary.estimatedReward - alt.estimatedReward).toFixed(2)} less)`
      );
    }
  }

  if (primary.warnings.length > 0) {
    parts.push(`\n${primary.warnings.join('\n')}`);
  }

  return parts.join('\n\n');
}

// ========== Fallback ==========
function createFallbackCombo(instrument?: Instrument): RecommendationCombo {
  return {
    instrument: instrument ?? {
      id: 'cash', type: 'wallet', name: 'Cash', issuer: 'N/A',
      isActive: true, createdAt: '', updatedAt: '',
    },
    effectiveRate: 0,
    estimatedReward: 0,
    rewardType: 'cashback',
    capInfo: { monthlyCapUsed: 0, monthlyCap: 0, remainingCap: 0 },
    warnings: [],
  };
}

// ========== Smart Defaults ==========
export async function getSmartDefaults(): Promise<Record<string, { upiApp: string; instrument: string; rate: number }>> {
  const categories = await db.categories.toArray();
  const defaults: Record<string, { upiApp: string; instrument: string; rate: number }> = {};

  for (const cat of categories.filter(c => !c.id.startsWith('income_'))) {
    const rec = await getRecommendation({
      categoryId: cat.id,
      amount: 500, // benchmark amount
      paymentMode: 'qr',
    });
    if (rec.primary.effectiveRate > 0) {
      defaults[cat.id] = {
        upiApp: rec.primary.upiApp?.name ?? 'Any',
        instrument: rec.primary.instrument.name,
        rate: rec.primary.effectiveRate,
      };
    }
  }

  return defaults;
}
