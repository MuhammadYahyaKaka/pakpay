// lists the forms use — operators, load packages, billers, banks
export const OPERATORS = ['Jazz', 'Zong', 'Telenor', 'Ufone'];

export const LOAD_PACKAGES = [
  { name: 'Easy Load Rs 50', amount: 50 },
  { name: 'Easy Load Rs 100', amount: 100 },
  { name: 'Easy Load Rs 200', amount: 200 },
  { name: 'Easy Load Rs 500', amount: 500 },
  { name: 'Weekly Bundle Rs 250', amount: 250 },
  { name: 'Monthly Bundle Rs 550', amount: 550 },
];

export const BILL_COMPANIES = [
  'KE — K-Electric',
  'LESCO — Electricity',
  'IESCO — Electricity',
  'SSGC — Gas',
  'SNGPL — Gas',
  'PTCL — Internet/Phone',
  'KWSB — Water (Karachi)',
];

export const BANKS = [
  'Meezan Bank',
  'HBL',
  'UBL',
  'MCB',
  'Allied Bank',
  'Bank Alfalah',
  'Faysal Bank',
  'Askari Bank',
  'NBP',
  'Soneri Bank',
];

export const TXN_TYPES = [
  { value: 'all', label: 'All' },
  { value: 'send_debit', label: 'Sent' },
  { value: 'send_credit', label: 'Received' },
  { value: 'add_money', label: 'Add Money' },
  { value: 'mobile_load', label: 'Mobile Load' },
  { value: 'bill_payment', label: 'Bill Payment' },
  { value: 'bank_transfer', label: 'Bank Transfer' },
  { value: 'admin_adjust', label: 'Admin Adjustment' },
];

export const fmt = (n) => `Rs ${Number(n || 0).toLocaleString('en-PK', { maximumFractionDigits: 2 })}`;
export const fmtDate = (iso) => new Date(iso).toLocaleString('en-PK', { dateStyle: 'medium', timeStyle: 'short' });
