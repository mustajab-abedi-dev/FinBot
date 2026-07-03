// ===== Core Types for FinBot =====

export type PaymentRail = 'UPI' | 'card_swipe' | 'card_online' | 'netbanking' | 'wallet' | 'cash' | 'neft_imps';
export type PaymentMode = 'online' | 'qr' | 'pos' | 'p2p' | 'bill_payment';
export type TransactionType = 'expense' | 'income' | 'transfer';
export type InstrumentType = 'credit_card' | 'debit_card' | 'bank_account' | 'wallet';
export type CardNetwork = 'RuPay' | 'Visa' | 'MasterCard' | 'Maestro' | 'Amex';
export type RewardType = 'cashback' | 'points' | 'coins' | 'cashpoints' | 'neucoins' | 'scratch_cards' | 'cred_coins';
export type RiskTier = 'established' | 'growing' | 'new_fintech';
export type Confidence = 'verified' | 'likely' | 'unverified';

export interface Category {
  id: string;
  name: string;
  icon: string;
  parentId?: string;
  isSystem: boolean;
}

export interface Instrument {
  id: string;
  type: InstrumentType;
  name: string;
  network?: CardNetwork;
  issuer: string;
  isActive: boolean;
  creditLimit?: number;
  billingCycleDay?: number;
  annualFee?: number;
  feeWaiverThreshold?: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UPIApp {
  id: string;
  name: string;
  isActive: boolean;
  rewardCurrency: RewardType;
  riskTier: RiskTier;
  notes?: string;
  createdAt: string;
}

export interface Transaction {
  id: string;
  amount: number;
  type: TransactionType;
  merchant?: string;
  categoryId: string;
  instrumentId?: string;
  upiAppId?: string;
  paymentRail?: PaymentRail;
  paymentMode?: PaymentMode;
  date: string;
  notes?: string;
  tags?: string[];
  isRecurring: boolean;
  rewardEarned: number;
  rewardCurrency?: RewardType;
  createdAt: string;
  updatedAt: string;
}

export interface RewardRule {
  id: string;
  sourceType: 'credit_card' | 'debit_card' | 'upi_app' | 'combo';
  sourceId: string;
  categoryId?: string;       // null = all categories
  merchantPattern?: string;
  paymentRail?: PaymentRail;
  paymentMode?: PaymentMode;
  rewardRate: number;        // percentage e.g. 3.0
  rewardType: RewardType;
  pointValue: number;        // ₹ per point/coin
  minAmount?: number;
  maxAmount?: number;
  monthlyCap?: number;       // max reward ₹ per month
  annualCap?: number;
  isExcluded: boolean;
  exclusionNote?: string;
  priority: number;
  confidence: Confidence;
  validFrom?: string;
  validUntil?: string;
  sourceUrl?: string;
  lastVerified?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface MonthlyInstrumentUsage {
  id: string;
  instrumentId: string;
  month: string;             // 'YYYY-MM'
  totalSpend: number;
  totalReward: number;
  categorySpend: Record<string, number>;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actionType: 'external_api_call' | 'rule_update' | 'data_export';
  description: string;
  dataSent?: string;
  dataReceived?: string;
  source: string;
  userApproved: boolean;
}

// ===== Recommendation Types =====

export interface PaymentContext {
  merchant?: string;
  categoryId: string;
  amount: number;
  paymentMode: PaymentMode;
}

export interface RecommendationCombo {
  upiApp?: UPIApp;
  instrument: Instrument;
  effectiveRate: number;      // computed effective reward %
  estimatedReward: number;    // ₹ value
  rewardType: RewardType;
  capInfo: {
    monthlyCapUsed: number;
    monthlyCap: number;
    remainingCap: number;
  };
  matchedRule?: RewardRule;
  warnings: string[];
}

export interface Recommendation {
  primary: RecommendationCombo;
  alternatives: RecommendationCombo[];
  explanation: string;
  disclaimer: string;
}

// ===== Analytics Types =====

export interface MonthlySummary {
  month: string;
  totalSpend: number;
  totalIncome: number;
  savingsRate: number;
  avgRewardRate: number;
  creditUtilization: number;
  topCategory: string;
  transactionCount: number;
}

export interface CategoryBreakdown {
  categoryId: string;
  categoryName: string;
  icon: string;
  amount: number;
  percentage: number;
  transactionCount: number;
}

export interface MerchantSpend {
  merchant: string;
  totalAmount: number;
  transactionCount: number;
  lastDate: string;
}

export interface TrendDataPoint {
  period: string;
  amount: number;
  count: number;
}
