export type ProductCategory =
  | 'Pharmaceutical'
  | 'Supplement'
  | 'Cosmetic'
  | 'Hygiene'
  | 'Equipment';

export const CATEGORY_LABELS: Record<ProductCategory, string> = {
  Pharmaceutical: 'دارویی',
  Supplement: 'مکمل',
  Cosmetic: 'آرایشی',
  Hygiene: 'بهداشتی',
  Equipment: 'تجهیزات',
};

export type PrescriptionType =
  | 'OTC'
  | 'Tamin'
  | 'Salamat'
  | 'ArmedForces';

export const PRESCRIPTION_TYPE_OPTIONS: {
  value: PrescriptionType;
  label: string;
  enabled: boolean;
  hint?: string;
}[] = [
  { value: 'OTC', label: 'فروش آزاد (OTC)', enabled: true },
  {
    value: 'Tamin',
    label: 'تأمین اجتماعی (به‌زودی)',
    enabled: false,
    hint: 'در نسخه‌های آینده فعال می‌شود',
  },
  {
    value: 'Salamat',
    label: 'بیمه سلامت ایران (به‌زودی)',
    enabled: false,
    hint: 'در نسخه‌های آینده فعال می‌شود',
  },
  {
    value: 'ArmedForces',
    label: 'نیروهای مسلح (به‌زودی)',
    enabled: false,
    hint: 'در نسخه‌های آینده فعال می‌شود',
  },
];

export type PaymentMethod = 'Cash' | 'POS' | 'Mixed';

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  Cash: 'نقدی',
  POS: 'کارتخوان',
  Mixed: 'ترکیبی',
};

export type UserRole = 'admin' | 'pharmacist' | 'technician';

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'مدیر داروخانه',
  pharmacist: 'داروساز مسئول',
  technician: 'نسخه‌پیچ',
};

export interface AuthUser {
  id: string;
  username: string;
  fullName: string;
  role: UserRole;
}

export interface Warehouse {
  id: string;
  code: string;
  name: string;
  description: string;
}

export interface DrugItem {
  id: string;
  virtualCode: string;
  genericCode: string;
  irc: string;
  nameFa: string;
  nameEn: string;
  category: ProductCategory;
  isGenericParent: boolean;
  parentGenericId?: string;
  warehouseId: string;
  warehouseName: string;
  quantityMax: number; // موجودی جزء (عدد / ورق / قرص)
  quantityMin: number; // موجودی کل (جعبه / بسته)
  packSize: number; // تعداد در هر بسته
  reorderPoint: number; // نقطه سفارش / کسری
  buyPrice: number; // قیمت خرید (تومان)
  unitPrice: number; // قیمت واحد جزء (تومان)
  consumerPrice: number; // قیمت مصرف‌کننده بسته (تومان)
  expirDate: string; // YYYY-MM-DD (ISO برای محاسبه دقیق)
  expirDateJalali: string; // YYYY/MM/DD (شمسی برای نمایش)
  shomarehGhafaseh: string; // شماره قفسه
  barcodes: string[];
}

export interface PrescriptionLineItem {
  drugId: string;
  virtualCode: string;
  genericCode: string;
  nameFa: string;
  nameEn: string;
  category: ProductCategory;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  technicalFeeApplied: boolean;
  technicalFeeAmount: number;
}

export interface Prescription {
  id: string;
  number: string;
  type: PrescriptionType;
  patientName: string;
  source: 'mobile' | 'windows';
  createdAt: string; // ISO
  dateJalali: string;
  timeLabel: string;
  items: PrescriptionLineItem[];
  itemsSubtotal: number;
  technicalFeeTotal: number;
  discount: number;
  grandTotal: number;
  paymentMethod: PaymentMethod;
  paymentStatus: 'Paid' | 'Pending';
  createdBy: string;
  note?: string;
}

export interface StocktakingRecord {
  id: string;
  drugId: string;
  drugNameFa: string;
  virtualCode: string;
  shomarehGhafaseh: string;
  systemQty: number;
  countedQty: number;
  discrepancy: number;
  updatedAt: string;
  updatedBy: string;
}

export interface StocktakingSession {
  id: string;
  title: string;
  warehouseId: string;
  warehouseName: string;
  dateJalali: string;
  status: 'Active' | 'Closed';
  records: StocktakingRecord[];
}

export interface FactorItem {
  drugId: string;
  drugNameFa: string;
  virtualCode: string;
  quantity: number;
  qtAward: number; // تعداد جایزه
  buyPrice: number;
  consumerPrice: number;
  expirDate: string;
  expirDateJalali: string;
  lineTotal: number;
}

export interface Distributor {
  id: string;
  name: string;
  phone: string;
}

export interface PurchaseFactor {
  id: string;
  factorNumber: string;
  distributorId: string;
  distributorName: string;
  invoiceDate: string; // ISO
  invoiceDateJalali: string;
  dueDate: string; // ISO سررسید
  dueDateJalali: string;
  totalAmount: number;
  totalAwardQty: number;
  status: 'Settled' | 'Pending';
  items: FactorItem[];
  createdBy: string;
}

export interface BarcodeMappingLog {
  id: string;
  barcode: string;
  mappingType: 'generic_parent' | 'standalone_brand';
  targetDrugId: string;
  targetDrugNameFa: string;
  mappedBy: string;
  mappedAtJalali: string;
}

export interface DashboardSummary {
  pharmacyName: string;
  otcTechnicalFeePerDrug: number;
  totalProducts: number;
  totalUnitsInStock: number;
  nearExpiryCount: number;
  lowOrNegativeStockCount: number;
  todaySalesCount: number;
  todaySalesTotal: number;
  todayTechnicalFeeTotal: number;
  activeStocktakingCount: number;
  pendingFactorsCount: number;
  recentPrescriptions: Prescription[];
}

export interface NearExpiryRow {
  id: string;
  virtualCode: string;
  nameFa: string;
  category: ProductCategory;
  warehouseName: string;
  shomarehGhafaseh: string;
  quantityMax: number;
  quantityMin: number;
  expirDateJalali: string;
  daysRemaining: number;
  stockValue: number;
}

export interface LowStockRow {
  id: string;
  virtualCode: string;
  nameFa: string;
  category: ProductCategory;
  warehouseName: string;
  shomarehGhafaseh: string;
  quantityMax: number;
  reorderPoint: number;
  deficit: number;
  isNegative: boolean;
}

export interface FactorWeightedDueReport {
  baseDateJalali: string;
  weightedDaysFromBase: number;
  weightedDueDateJalali: string;
  totalPendingAmount: number;
  factors: {
    factorNumber: string;
    distributorName: string;
    invoiceDateJalali: string;
    dueDateJalali: string;
    daysUntilDue: number;
    totalAmount: number;
    weightPercent: number;
  }[];
}

export interface CategorySalesRow {
  category: ProductCategory;
  categoryLabel: string;
  itemCount: number;
  unitsSold: number;
  grossSales: number;
  technicalFeeTotal: number;
  sharePercent: number;
}

export interface OfflineQueueItem {
  id: string;
  type: 'prescription' | 'stocktake_count' | 'factor' | 'barcode_map';
  label: string;
  endpoint: string;
  method: 'POST' | 'PUT';
  payload: unknown;
  createdAt: string;
}

export type AppScreen =
  | 'dashboard'
  | 'new-prescription'
  | 'prescriptions'
  | 'inventory'
  | 'stocktaking'
  | 'invoices'
  | 'reports'
  | 'barcode-mapping'
  | 'settings';
