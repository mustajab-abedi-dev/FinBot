import { db } from './database';
import type {
  Category,
  Instrument,
  UPIApp,
  RewardRule,
  Transaction,
} from '../types';
import { v4 as uuid } from 'uuid';

// ========== Categories ==========
const CATEGORIES: Category[] = [
  { id: 'food', name: 'Food & Dining', icon: '🍕', isSystem: true },
  { id: 'grocery', name: 'Groceries', icon: '🛒', isSystem: true },
  { id: 'fuel', name: 'Fuel', icon: '⛽', isSystem: true },
  { id: 'shopping_online', name: 'Online Shopping', icon: '📦', isSystem: true },
  { id: 'shopping_offline', name: 'Offline Shopping', icon: '🛍️', isSystem: true },
  { id: 'transport', name: 'Transport', icon: '🚇', isSystem: true },
  { id: 'utilities', name: 'Utilities & Bills', icon: '💡', isSystem: true },
  { id: 'entertainment', name: 'Entertainment', icon: '🎬', isSystem: true },
  { id: 'health', name: 'Health & Pharmacy', icon: '💊', isSystem: true },
  { id: 'education', name: 'Education', icon: '📚', isSystem: true },
  { id: 'rent', name: 'Rent', icon: '🏠', isSystem: true },
  { id: 'subscriptions', name: 'Subscriptions', icon: '🔄', isSystem: true },
  { id: 'travel', name: 'Travel', icon: '✈️', isSystem: true },
  { id: 'insurance', name: 'Insurance', icon: '🛡️', isSystem: true },
  { id: 'investment', name: 'Investment', icon: '📈', isSystem: true },
  { id: 'recharge', name: 'Recharge & TopUp', icon: '📱', isSystem: true },
  { id: 'government', name: 'Government', icon: '🏛️', isSystem: true },
  { id: 'p2p', name: 'Peer Transfer', icon: '🤝', isSystem: true },
  { id: 'other', name: 'Other', icon: '📋', isSystem: true },
  { id: 'income_salary', name: 'Salary/Stipend', icon: '💰', isSystem: true },
  { id: 'income_freelance', name: 'Freelance Income', icon: '💻', isSystem: true },
  { id: 'income_other', name: 'Other Income', icon: '🎁', isSystem: true },
];

// ========== UPI Apps ==========
const UPI_APPS: UPIApp[] = [
  {
    id: 'pop',
    name: 'POP (POP UPI)',
    isActive: true,
    rewardCurrency: 'coins',
    riskTier: 'growing',
    notes: 'POPcoins on every transaction. 1 coin ≈ ₹1 redeemable on POPshop partners. Co-branded YES BANK RuPay CC available.',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'gpay',
    name: 'Google Pay',
    isActive: true,
    rewardCurrency: 'scratch_cards',
    riskTier: 'established',
    notes: 'Campaign-based scratch cards. Variable rewards. Check Offers section before paying. Strong bill payment rewards.',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'payzapp',
    name: 'PayZApp',
    isActive: true,
    rewardCurrency: 'cashback',
    riskTier: 'established',
    notes: 'HDFC Bank\'s UPI app. Extra CashPoints when HDFC cards are used via PayZApp. Integrated with HDFC rewards.',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'fampay',
    name: 'FamPay',
    isActive: true,
    rewardCurrency: 'cashback',
    riskTier: 'growing',
    notes: 'UPI app for teens/young adults. FamCard (prepaid card). Occasional cashback offers.',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'phonepe',
    name: 'PhonePe',
    isActive: false,
    rewardCurrency: 'scratch_cards',
    riskTier: 'established',
    notes: 'India\'s largest UPI app. Rotating offers, scratch card rewards. Good for insurance & investment integration.',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'paytm',
    name: 'Paytm',
    isActive: false,
    rewardCurrency: 'cashback',
    riskTier: 'established',
    notes: 'Wallet + UPI ecosystem. Occasional cashback on bill payments & recharges.',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'cred',
    name: 'CRED',
    isActive: false,
    rewardCurrency: 'cred_coins',
    riskTier: 'established',
    notes: 'Rewards for credit card bill payments. UPI via RuPay CC. Premium user experience.',
    createdAt: new Date().toISOString(),
  },
];

// ========== Instruments (Cards & Accounts) ==========
const INSTRUMENTS: Instrument[] = [
  // User's actual card
  {
    id: 'hdfc_millennia_debit',
    type: 'debit_card',
    name: 'HDFC Millennia Debit Card',
    network: 'Visa',
    issuer: 'HDFC Bank',
    isActive: true,
    annualFee: 500,
    feeWaiverThreshold: 0,
    notes: 'Primary debit card. 1% cashback on online spends, 0.5% on others. Max ₹400/month.',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  // Popular credit cards for seed data (not owned yet)
  {
    id: 'hdfc_rupay_upi_cc',
    type: 'credit_card',
    name: 'HDFC UPI RuPay Credit Card',
    network: 'RuPay',
    issuer: 'HDFC Bank',
    isActive: false,
    creditLimit: 50000,
    billingCycleDay: 1,
    annualFee: 99,
    feeWaiverThreshold: 25000,
    notes: 'Virtual-first RuPay CC for UPI. 3% on grocery/dining, 2% on utilities, 1% others. Caps at 500 pts/month per category.',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'sbi_cashback_cc',
    type: 'credit_card',
    name: 'SBI Cashback Credit Card',
    network: 'Visa',
    issuer: 'SBI Card',
    isActive: false,
    creditLimit: 100000,
    billingCycleDay: 5,
    annualFee: 999,
    feeWaiverThreshold: 200000,
    notes: 'Flat 5% cashback on online spends. No categories to track. ₹5000 annual cashback cap.',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'tata_neu_infinity',
    type: 'credit_card',
    name: 'Tata Neu Infinity HDFC Card',
    network: 'RuPay',
    issuer: 'HDFC Bank',
    isActive: false,
    creditLimit: 200000,
    billingCycleDay: 10,
    annualFee: 1499,
    feeWaiverThreshold: 300000,
    notes: '5% NeuCoins on Tata brands, 1.5% on retail/UPI, 0.5% on other UPI. Lounge access included.',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'axis_ace_cc',
    type: 'credit_card',
    name: 'Axis Bank ACE Credit Card',
    network: 'Visa',
    issuer: 'Axis Bank',
    isActive: false,
    creditLimit: 150000,
    billingCycleDay: 15,
    annualFee: 499,
    feeWaiverThreshold: 200000,
    notes: '5% on bill payments via Google Pay, 4% on Swiggy/Zomato, 2% on others. Popular for utility payments.',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'au_lit_cc',
    type: 'credit_card',
    name: 'AU Small Finance LIT Credit Card',
    network: 'Visa',
    issuer: 'AU Small Finance Bank',
    isActive: false,
    creditLimit: 75000,
    billingCycleDay: 1,
    annualFee: 0,
    feeWaiverThreshold: 0,
    notes: 'Lifetime free. Choose 3 categories for 3.5% reward rate. Customizable rewards. Good starter card.',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'hdfc_savings',
    type: 'bank_account',
    name: 'HDFC Savings Account',
    issuer: 'HDFC Bank',
    isActive: true,
    notes: 'Primary bank account linked to UPI apps.',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

// ========== Reward Rules ==========
const REWARD_RULES: RewardRule[] = [
  // --- HDFC Millennia Debit Card ---
  {
    id: uuid(), sourceType: 'debit_card', sourceId: 'hdfc_millennia_debit',
    categoryId: 'shopping_online', rewardRate: 1.0, rewardType: 'cashback', pointValue: 1.0,
    monthlyCap: 400, isExcluded: false, priority: 10, confidence: 'verified',
    notes: '1% cashback on online spends via HDFC Millennia Debit',
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  },
  {
    id: uuid(), sourceType: 'debit_card', sourceId: 'hdfc_millennia_debit',
    rewardRate: 0.5, rewardType: 'cashback', pointValue: 1.0,
    monthlyCap: 400, isExcluded: false, priority: 1, confidence: 'verified',
    notes: '0.5% on all other spends via Millennia Debit',
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  },

  // --- HDFC UPI RuPay CC ---
  {
    id: uuid(), sourceType: 'credit_card', sourceId: 'hdfc_rupay_upi_cc',
    categoryId: 'grocery', rewardRate: 3.0, rewardType: 'cashpoints', pointValue: 0.25,
    monthlyCap: 125, isExcluded: false, priority: 20, confidence: 'verified',
    notes: '3% CashPoints on groceries (500 pts × ₹0.25 = ₹125 effective cap)',
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  },
  {
    id: uuid(), sourceType: 'credit_card', sourceId: 'hdfc_rupay_upi_cc',
    categoryId: 'food', rewardRate: 3.0, rewardType: 'cashpoints', pointValue: 0.25,
    monthlyCap: 125, isExcluded: false, priority: 20, confidence: 'verified',
    notes: '3% CashPoints on dining',
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  },
  {
    id: uuid(), sourceType: 'credit_card', sourceId: 'hdfc_rupay_upi_cc',
    categoryId: 'utilities', rewardRate: 2.0, rewardType: 'cashpoints', pointValue: 0.25,
    monthlyCap: 125, isExcluded: false, priority: 15, confidence: 'verified',
    notes: '2% CashPoints on utility bills',
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  },
  {
    id: uuid(), sourceType: 'credit_card', sourceId: 'hdfc_rupay_upi_cc',
    rewardRate: 1.0, rewardType: 'cashpoints', pointValue: 0.25,
    monthlyCap: 125, isExcluded: false, priority: 5, confidence: 'verified',
    notes: '1% CashPoints on all other retail spends',
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  },
  // Exclusions for HDFC RuPay CC
  {
    id: uuid(), sourceType: 'credit_card', sourceId: 'hdfc_rupay_upi_cc',
    categoryId: 'rent', rewardRate: 0, rewardType: 'cashpoints', pointValue: 0.25,
    isExcluded: true, priority: 100, confidence: 'verified',
    exclusionNote: 'Rent payments excluded from rewards',
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  },
  {
    id: uuid(), sourceType: 'credit_card', sourceId: 'hdfc_rupay_upi_cc',
    categoryId: 'fuel', rewardRate: 0, rewardType: 'cashpoints', pointValue: 0.25,
    isExcluded: true, priority: 100, confidence: 'verified',
    exclusionNote: 'Fuel spends excluded from rewards',
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  },
  {
    id: uuid(), sourceType: 'credit_card', sourceId: 'hdfc_rupay_upi_cc',
    categoryId: 'government', rewardRate: 0, rewardType: 'cashpoints', pointValue: 0.25,
    isExcluded: true, priority: 100, confidence: 'verified',
    exclusionNote: 'Government payments excluded from rewards',
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  },

  // --- SBI Cashback CC ---
  {
    id: uuid(), sourceType: 'credit_card', sourceId: 'sbi_cashback_cc',
    categoryId: 'shopping_online', rewardRate: 5.0, rewardType: 'cashback', pointValue: 1.0,
    annualCap: 5000, isExcluded: false, priority: 25, confidence: 'verified',
    notes: 'Flat 5% cashback on all online transactions',
    paymentMode: 'online',
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  },
  {
    id: uuid(), sourceType: 'credit_card', sourceId: 'sbi_cashback_cc',
    rewardRate: 1.0, rewardType: 'cashback', pointValue: 1.0,
    annualCap: 5000, isExcluded: false, priority: 5, confidence: 'verified',
    notes: '1% on all other spends',
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  },

  // --- Tata Neu Infinity ---
  {
    id: uuid(), sourceType: 'credit_card', sourceId: 'tata_neu_infinity',
    rewardRate: 1.5, rewardType: 'neucoins', pointValue: 1.0,
    monthlyCap: 500, isExcluded: false, priority: 10, confidence: 'verified',
    paymentRail: 'UPI',
    notes: '1.5% NeuCoins on retail/UPI transactions',
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  },
  {
    id: uuid(), sourceType: 'credit_card', sourceId: 'tata_neu_infinity',
    rewardRate: 5.0, rewardType: 'neucoins', pointValue: 1.0,
    monthlyCap: 500, isExcluded: false, priority: 25, confidence: 'verified',
    merchantPattern: 'tata|bigbasket|croma|westside|titan|tanishq',
    notes: '5% NeuCoins on Tata brand purchases',
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  },

  // --- Axis ACE ---
  {
    id: uuid(), sourceType: 'credit_card', sourceId: 'axis_ace_cc',
    categoryId: 'utilities', rewardRate: 5.0, rewardType: 'cashback', pointValue: 1.0,
    monthlyCap: 500, isExcluded: false, priority: 25, confidence: 'verified',
    notes: '5% cashback on bill payments via Google Pay',
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  },
  {
    id: uuid(), sourceType: 'credit_card', sourceId: 'axis_ace_cc',
    categoryId: 'food', rewardRate: 4.0, rewardType: 'cashback', pointValue: 1.0,
    monthlyCap: 500, isExcluded: false, priority: 20, confidence: 'verified',
    merchantPattern: 'swiggy|zomato',
    notes: '4% cashback on Swiggy/Zomato',
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  },
  {
    id: uuid(), sourceType: 'credit_card', sourceId: 'axis_ace_cc',
    rewardRate: 2.0, rewardType: 'cashback', pointValue: 1.0,
    monthlyCap: 500, isExcluded: false, priority: 5, confidence: 'verified',
    notes: '2% cashback on all other spends',
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  },

  // --- AU LIT ---
  {
    id: uuid(), sourceType: 'credit_card', sourceId: 'au_lit_cc',
    rewardRate: 3.5, rewardType: 'points', pointValue: 0.25,
    isExcluded: false, priority: 15, confidence: 'verified',
    notes: '3.5% reward on chosen categories (customizable). Lifetime free card.',
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  },
];

// ========== Sample Transactions ==========
const now = new Date();
const thisMonth = now.toISOString().slice(0, 7);
const today = now.toISOString().slice(0, 10);

function daysAgo(n: number) {
  const d = new Date(now);
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

const SAMPLE_TRANSACTIONS: Transaction[] = [
  {
    id: uuid(), amount: 349, type: 'expense', merchant: 'Swiggy',
    categoryId: 'food', instrumentId: 'hdfc_millennia_debit', upiAppId: 'gpay',
    paymentRail: 'UPI', paymentMode: 'online', date: daysAgo(0),
    isRecurring: false, rewardEarned: 1.75, rewardCurrency: 'cashback',
    tags: [], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  },
  {
    id: uuid(), amount: 1250, type: 'expense', merchant: 'Amazon India',
    categoryId: 'shopping_online', instrumentId: 'hdfc_millennia_debit', upiAppId: 'gpay',
    paymentRail: 'UPI', paymentMode: 'online', date: daysAgo(1),
    isRecurring: false, rewardEarned: 12.50, rewardCurrency: 'cashback',
    tags: [], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  },
  {
    id: uuid(), amount: 2100, type: 'expense', merchant: 'Ratnadeep Supermarket',
    categoryId: 'grocery', instrumentId: 'hdfc_millennia_debit', upiAppId: 'payzapp',
    paymentRail: 'UPI', paymentMode: 'qr', date: daysAgo(2),
    isRecurring: false, rewardEarned: 10.50, rewardCurrency: 'cashback',
    tags: [], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  },
  {
    id: uuid(), amount: 150, type: 'expense', merchant: 'Hyderabad Metro',
    categoryId: 'transport', instrumentId: 'hdfc_millennia_debit', upiAppId: 'pop',
    paymentRail: 'UPI', paymentMode: 'qr', date: daysAgo(2),
    isRecurring: false, rewardEarned: 0.75, rewardCurrency: 'cashback',
    tags: [], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  },
  {
    id: uuid(), amount: 499, type: 'expense', merchant: 'Netflix',
    categoryId: 'subscriptions', instrumentId: 'hdfc_millennia_debit',
    paymentRail: 'card_online', paymentMode: 'online', date: daysAgo(3),
    isRecurring: true, rewardEarned: 4.99, rewardCurrency: 'cashback',
    tags: ['subscription', 'recurring'], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  },
  {
    id: uuid(), amount: 650, type: 'expense', merchant: 'Shell Fuel Station',
    categoryId: 'fuel', instrumentId: 'hdfc_millennia_debit',
    paymentRail: 'UPI', paymentMode: 'qr', date: daysAgo(4),
    isRecurring: false, rewardEarned: 0, rewardCurrency: 'cashback',
    tags: [], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  },
  {
    id: uuid(), amount: 899, type: 'expense', merchant: 'Reliance Digital',
    categoryId: 'shopping_offline', instrumentId: 'hdfc_millennia_debit', upiAppId: 'pop',
    paymentRail: 'UPI', paymentMode: 'qr', date: daysAgo(5),
    isRecurring: false, rewardEarned: 4.50, rewardCurrency: 'cashback',
    tags: [], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  },
  {
    id: uuid(), amount: 1200, type: 'expense', merchant: 'Electricity Bill - TSSPDCL',
    categoryId: 'utilities', instrumentId: 'hdfc_millennia_debit', upiAppId: 'gpay',
    paymentRail: 'UPI', paymentMode: 'bill_payment', date: daysAgo(6),
    isRecurring: true, rewardEarned: 6.0, rewardCurrency: 'cashback',
    tags: ['bill', 'recurring'], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  },
  {
    id: uuid(), amount: 280, type: 'expense', merchant: 'Zomato',
    categoryId: 'food', instrumentId: 'hdfc_millennia_debit', upiAppId: 'gpay',
    paymentRail: 'UPI', paymentMode: 'online', date: daysAgo(7),
    isRecurring: false, rewardEarned: 1.40, rewardCurrency: 'cashback',
    tags: [], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  },
  {
    id: uuid(), amount: 3500, type: 'expense', merchant: 'Flipkart',
    categoryId: 'shopping_online', instrumentId: 'hdfc_millennia_debit', upiAppId: 'payzapp',
    paymentRail: 'UPI', paymentMode: 'online', date: daysAgo(8),
    isRecurring: false, rewardEarned: 35, rewardCurrency: 'cashback',
    tags: [], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  },
  {
    id: uuid(), amount: 180, type: 'expense', merchant: 'Chai Point',
    categoryId: 'food', instrumentId: 'hdfc_millennia_debit', upiAppId: 'fampay',
    paymentRail: 'UPI', paymentMode: 'qr', date: daysAgo(9),
    isRecurring: false, rewardEarned: 0.90, rewardCurrency: 'cashback',
    tags: [], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  },
  {
    id: uuid(), amount: 799, type: 'expense', merchant: 'Jio Recharge',
    categoryId: 'recharge', instrumentId: 'hdfc_millennia_debit', upiAppId: 'gpay',
    paymentRail: 'UPI', paymentMode: 'bill_payment', date: daysAgo(10),
    isRecurring: true, rewardEarned: 4.0, rewardCurrency: 'cashback',
    tags: ['recharge', 'recurring'], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  },
  {
    id: uuid(), amount: 450, type: 'expense', merchant: 'PVR Cinemas',
    categoryId: 'entertainment', instrumentId: 'hdfc_millennia_debit', upiAppId: 'pop',
    paymentRail: 'UPI', paymentMode: 'online', date: daysAgo(12),
    isRecurring: false, rewardEarned: 2.25, rewardCurrency: 'cashback',
    tags: [], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  },
  {
    id: uuid(), amount: 1500, type: 'expense', merchant: 'More Supermarket',
    categoryId: 'grocery', instrumentId: 'hdfc_millennia_debit', upiAppId: 'payzapp',
    paymentRail: 'UPI', paymentMode: 'qr', date: daysAgo(14),
    isRecurring: false, rewardEarned: 7.50, rewardCurrency: 'cashback',
    tags: [], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  },
  {
    id: uuid(), amount: 200, type: 'expense', merchant: 'Apollo Pharmacy',
    categoryId: 'health', instrumentId: 'hdfc_millennia_debit', upiAppId: 'gpay',
    paymentRail: 'UPI', paymentMode: 'qr', date: daysAgo(15),
    isRecurring: false, rewardEarned: 1.0, rewardCurrency: 'cashback',
    tags: [], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  },
];

// ========== Seed Function ==========
export async function seedDatabase() {
  const categoryCount = await db.categories.count();
  if (categoryCount > 0) return; // Already seeded

  console.log('🌱 Seeding FinBot database...');

  await db.transaction('rw',
    [db.categories, db.instruments, db.upiApps, db.rewardRules, db.transactions],
    async () => {
      await db.categories.bulkAdd(CATEGORIES);
      await db.instruments.bulkAdd(INSTRUMENTS);
      await db.upiApps.bulkAdd(UPI_APPS);
      await db.rewardRules.bulkAdd(REWARD_RULES);
      await db.transactions.bulkAdd(SAMPLE_TRANSACTIONS);
    }
  );

  console.log('✅ Database seeded successfully');
}
