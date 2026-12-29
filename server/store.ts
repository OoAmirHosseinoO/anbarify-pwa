import crypto from 'crypto';
import type {
  BarcodeMappingLog,
  CategorySalesRow,
  DashboardSummary,
  Distributor,
  DrugItem,
  FactorItem,
  FactorWeightedDueReport,
  LowStockRow,
  NearExpiryRow,
  PaymentMethod,
  Prescription,
  PrescriptionLineItem,
  PrescriptionType,
  ProductCategory,
  PurchaseFactor,
  StocktakingSession,
  Warehouse,
} from '../src/types/pharmacy.ts';
import { CATEGORY_LABELS } from '../src/types/pharmacy.ts';

const PHARMACY_NAME = process.env.PHARMACY_NAME?.trim() || 'داروخانه شبانه‌روزی دکتر رازی';

export let otcTechnicalFeePerDrug = 15000; // تومان برای هر قلم دارویی (Pharmaceutical)

export function setOtcTechnicalFee(value: number): number {
  const clean = Math.max(0, Math.min(500000, Math.round(value)));
  otcTechnicalFeePerDrug = clean;
  return otcTechnicalFeePerDrug;
}

export function getPharmacyName(): string {
  return PHARMACY_NAME;
}

function toJalaliString(date: Date): string {
  try {
    return new Intl.DateTimeFormat('fa-IR-u-nu-latn', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10).replace(/-/g, '/');
  }
}

function toTimeLabel(date: Date): string {
  try {
    return new Intl.DateTimeFormat('fa-IR-u-nu-latn', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(date);
  } catch {
    return date.toTimeString().slice(0, 5);
  }
}

function isoDaysFromNow(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function jalaliDaysFromNow(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return toJalaliString(d);
}

function daysBetween(fromIso: string, toIso: string): number {
  const msPerDay = 1000 * 60 * 60 * 24;
  const from = new Date(fromIso);
  const to = new Date(toIso);
  from.setHours(0, 0, 0, 0);
  to.setHours(0, 0, 0, 0);
  return Math.round((to.getTime() - from.getTime()) / msPerDay);
}

export const warehouses: Warehouse[] = [
  { id: 'wh-1', code: 'ANB-01', name: 'انبار مرکزی', description: 'ذخیره عمده داروها و سرم‌ها' },
  { id: 'wh-2', code: 'ANB-02', name: 'قفسه نسخه', description: 'واحد نسخه‌پیچی و OTC روزانه' },
  { id: 'wh-3', code: 'ANB-03', name: 'انبار یخچالی', description: 'داروهای زنجیره سرد (۲ تا ۸ درجه)' },
  { id: 'wh-4', code: 'ANB-04', name: 'بخش مکمل و آرایشی', description: 'قفسه‌های آزاد مکمل، آرایشی و بهداشتی' },
];

export const distributors: Distributor[] = [
  { id: 'dist-1', name: 'پخش رازی', phone: '021-88991100' },
  { id: 'dist-2', name: 'پخش هجرت', phone: '021-44225500' },
  { id: 'dist-3', name: 'پخش قاسم ایران', phone: '021-66447788' },
  { id: 'dist-4', name: 'داروپخش', phone: '021-55332211' },
  { id: 'dist-5', name: 'توزیع‌داروی سها', phone: '021-88774422' },
];

export const drugs: DrugItem[] = [
  {
    id: 'd-1',
    virtualCode: '10142',
    genericCode: '00247',
    irc: '1228014592001124',
    nameFa: 'آموکسی‌سیلین ۵۰۰ میلی‌گرم (کپسول)',
    nameEn: 'Amoxicillin 500mg Cap',
    category: 'Pharmaceutical',
    isGenericParent: true,
    warehouseId: 'wh-2',
    warehouseName: 'قفسه نسخه',
    quantityMax: 240,
    quantityMin: 24,
    packSize: 10,
    reorderPoint: 80,
    buyPrice: 28000,
    unitPrice: 3600,
    consumerPrice: 36000,
    expirDate: isoDaysFromNow(280),
    expirDateJalali: jalaliDaysFromNow(280),
    shomarehGhafaseh: 'A-12',
    barcodes: ['06260154600124', '0106260154600124'],
  },
  {
    id: 'd-2',
    virtualCode: '10205',
    genericCode: '00001',
    irc: '1228000123456789',
    nameFa: 'استامینوفن ۵۰۰ میلی‌گرم (قرص)',
    nameEn: 'Acetaminophen 500mg Tab',
    category: 'Pharmaceutical',
    isGenericParent: true,
    warehouseId: 'wh-2',
    warehouseName: 'قفسه نسخه',
    quantityMax: 380,
    quantityMin: 38,
    packSize: 10,
    reorderPoint: 100,
    buyPrice: 12000,
    unitPrice: 1600,
    consumerPrice: 16000,
    expirDate: isoDaysFromNow(45),
    expirDateJalali: jalaliDaysFromNow(45),
    shomarehGhafaseh: 'A-03',
    barcodes: ['06260154600209'],
  },
  {
    id: 'd-3',
    virtualCode: '10311',
    genericCode: '01542',
    irc: '1228015420099112',
    nameFa: 'متفورمین ۵۰۰ میلی‌گرم (قرص)',
    nameEn: 'Metformin 500mg Tab',
    category: 'Pharmaceutical',
    isGenericParent: true,
    warehouseId: 'wh-2',
    warehouseName: 'قفسه نسخه',
    quantityMax: 30,
    quantityMin: 3,
    packSize: 10,
    reorderPoint: 100,
    buyPrice: 19000,
    unitPrice: 2500,
    consumerPrice: 25000,
    expirDate: isoDaysFromNow(410),
    expirDateJalali: jalaliDaysFromNow(410),
    shomarehGhafaseh: 'B-08',
    barcodes: ['06260154600315'],
  },
  {
    id: 'd-4',
    virtualCode: '10408',
    genericCode: '03219',
    irc: '1228032190088123',
    nameFa: 'آتورواستاتین ۲۰ میلی‌گرم (قرص)',
    nameEn: 'Atorvastatin 20mg Tab',
    category: 'Pharmaceutical',
    isGenericParent: true,
    warehouseId: 'wh-2',
    warehouseName: 'قفسه نسخه',
    quantityMax: -8,
    quantityMin: -1,
    packSize: 10,
    reorderPoint: 60,
    buyPrice: 24000,
    unitPrice: 3100,
    consumerPrice: 31000,
    expirDate: isoDaysFromNow(22),
    expirDateJalali: jalaliDaysFromNow(22),
    shomarehGhafaseh: 'B-14',
    barcodes: ['06260154600407'],
  },
  {
    id: 'd-5',
    virtualCode: '10520',
    genericCode: '04110',
    irc: '1228041100077211',
    nameFa: 'پنتوپرازول ۴۰ میلی‌گرم (قرص)',
    nameEn: 'Pantoprazole 40mg Tab',
    category: 'Pharmaceutical',
    isGenericParent: true,
    warehouseId: 'wh-1',
    warehouseName: 'انبار مرکزی',
    quantityMax: 160,
    quantityMin: 16,
    packSize: 10,
    reorderPoint: 60,
    buyPrice: 34000,
    unitPrice: 4400,
    consumerPrice: 44000,
    expirDate: isoDaysFromNow(190),
    expirDateJalali: jalaliDaysFromNow(190),
    shomarehGhafaseh: 'C-02',
    barcodes: ['06260154600520'],
  },
  {
    id: 'd-6',
    virtualCode: '10633',
    genericCode: '05128',
    irc: '1228051280033451',
    nameFa: 'لوزارتان ۲۵ میلی‌گرم (قرص)',
    nameEn: 'Losartan 25mg Tab',
    category: 'Pharmaceutical',
    isGenericParent: true,
    warehouseId: 'wh-1',
    warehouseName: 'انبار مرکزی',
    quantityMax: 140,
    quantityMin: 14,
    packSize: 10,
    reorderPoint: 50,
    buyPrice: 21000,
    unitPrice: 2700,
    consumerPrice: 27000,
    expirDate: isoDaysFromNow(72),
    expirDateJalali: jalaliDaysFromNow(72),
    shomarehGhafaseh: 'C-09',
    barcodes: ['06260154600636'],
  },
  {
    id: 'd-7',
    virtualCode: '10790',
    genericCode: '08901',
    irc: '1228089010011223',
    nameFa: 'انسولین گلارژین ۱۰۰ واحد (قلم)',
    nameEn: 'Insulin Glargine 100U Pen',
    category: 'Pharmaceutical',
    isGenericParent: true,
    warehouseId: 'wh-3',
    warehouseName: 'انبار یخچالی',
    quantityMax: 14,
    quantityMin: 14,
    packSize: 1,
    reorderPoint: 20,
    buyPrice: 210000,
    unitPrice: 245000,
    consumerPrice: 245000,
    expirDate: isoDaysFromNow(52),
    expirDateJalali: jalaliDaysFromNow(52),
    shomarehGhafaseh: 'F-01',
    barcodes: ['06260154600797'],
  },
  {
    id: 'd-8',
    virtualCode: '10844',
    genericCode: '02341',
    irc: '1228023410090011',
    nameFa: 'آزیترومایسین ۲۵۰ میلی‌گرم (کپسول)',
    nameEn: 'Azithromycin 250mg Cap',
    category: 'Pharmaceutical',
    isGenericParent: true,
    warehouseId: 'wh-2',
    warehouseName: 'قفسه نسخه',
    quantityMax: 96,
    quantityMin: 16,
    packSize: 6,
    reorderPoint: 48,
    buyPrice: 41000,
    unitPrice: 8800,
    consumerPrice: 52800,
    expirDate: isoDaysFromNow(320),
    expirDateJalali: jalaliDaysFromNow(320),
    shomarehGhafaseh: 'A-19',
    barcodes: ['06260154600841'],
  },
  {
    id: 'd-9',
    virtualCode: '20112',
    genericCode: 'SUP-D3',
    irc: '1228901120004411',
    nameFa: 'ویتامین D3 ۲۰۰۰ واحد یوروویتال',
    nameEn: 'Vitamin D3 2000 IU Softgel',
    category: 'Supplement',
    isGenericParent: false,
    warehouseId: 'wh-4',
    warehouseName: 'بخش مکمل و آرایشی',
    quantityMax: 42,
    quantityMin: 42,
    packSize: 1,
    reorderPoint: 15,
    buyPrice: 115000,
    unitPrice: 148000,
    consumerPrice: 148000,
    expirDate: isoDaysFromNow(510),
    expirDateJalali: jalaliDaysFromNow(510),
    shomarehGhafaseh: 'S-04',
    barcodes: ['06260991100112'],
  },
  {
    id: 'd-10',
    virtualCode: '20245',
    genericCode: 'SUP-ZN',
    irc: '1228902450008812',
    nameFa: 'کپسول زینک پلاس ۱۰ میلی‌گرم',
    nameEn: 'Zinc Plus 10mg Cap',
    category: 'Supplement',
    isGenericParent: false,
    warehouseId: 'wh-4',
    warehouseName: 'بخش مکمل و آرایشی',
    quantityMax: 28,
    quantityMin: 28,
    packSize: 1,
    reorderPoint: 12,
    buyPrice: 165000,
    unitPrice: 215000,
    consumerPrice: 215000,
    expirDate: isoDaysFromNow(360),
    expirDateJalali: jalaliDaysFromNow(360),
    shomarehGhafaseh: 'S-07',
    barcodes: ['06260991100242'],
  },
  {
    id: 'd-11',
    virtualCode: '20309',
    genericCode: 'SUP-OM3',
    irc: '1228903090005521',
    nameFa: 'امگا ۳ ۱۰۰۰ میلی‌گرم ۶۰ عددی',
    nameEn: 'Omega-3 1000mg 60 Softgel',
    category: 'Supplement',
    isGenericParent: false,
    warehouseId: 'wh-4',
    warehouseName: 'بخش مکمل و آرایشی',
    quantityMax: 6,
    quantityMin: 6,
    packSize: 1,
    reorderPoint: 12,
    buyPrice: 290000,
    unitPrice: 365000,
    consumerPrice: 365000,
    expirDate: isoDaysFromNow(85),
    expirDateJalali: jalaliDaysFromNow(85),
    shomarehGhafaseh: 'S-11',
    barcodes: ['06260991100303'],
  },
  {
    id: 'd-12',
    virtualCode: '30104',
    genericCode: 'COS-SUN',
    irc: '1228801040001299',
    nameFa: 'ضدآفتاب بی‌رنگ SPF50 پریم',
    nameEn: 'Prime Invisible Sunscreen SPF50',
    category: 'Cosmetic',
    isGenericParent: false,
    warehouseId: 'wh-4',
    warehouseName: 'بخش مکمل و آرایشی',
    quantityMax: 19,
    quantityMin: 19,
    packSize: 1,
    reorderPoint: 8,
    buyPrice: 320000,
    unitPrice: 410000,
    consumerPrice: 410000,
    expirDate: isoDaysFromNow(430),
    expirDateJalali: jalaliDaysFromNow(430),
    shomarehGhafaseh: 'M-02',
    barcodes: ['06260881100104'],
  },
  {
    id: 'd-13',
    virtualCode: '30218',
    genericCode: 'COS-MOI',
    irc: '1228802180003312',
    nameFa: 'کرم آبرسان دست و صورت سی‌گل',
    nameEn: 'Seagull Moisturizing Cream',
    category: 'Cosmetic',
    isGenericParent: false,
    warehouseId: 'wh-4',
    warehouseName: 'بخش مکمل و آرایشی',
    quantityMax: 25,
    quantityMin: 25,
    packSize: 1,
    reorderPoint: 10,
    buyPrice: 98000,
    unitPrice: 132000,
    consumerPrice: 132000,
    expirDate: isoDaysFromNow(300),
    expirDateJalali: jalaliDaysFromNow(300),
    shomarehGhafaseh: 'M-06',
    barcodes: ['06260881100210'],
  },
  {
    id: 'd-14',
    virtualCode: '40107',
    genericCode: 'HYG-SHM',
    irc: '1228701070006651',
    nameFa: 'شامپو ضدشوره سریتا ۲۰۰ میل',
    nameEn: 'Cerita Anti-Dandruff Shampoo 200ml',
    category: 'Hygiene',
    isGenericParent: false,
    warehouseId: 'wh-4',
    warehouseName: 'بخش مکمل و آرایشی',
    quantityMax: 14,
    quantityMin: 14,
    packSize: 1,
    reorderPoint: 10,
    buyPrice: 145000,
    unitPrice: 189000,
    consumerPrice: 189000,
    expirDate: isoDaysFromNow(38),
    expirDateJalali: jalaliDaysFromNow(38),
    shomarehGhafaseh: 'H-01',
    barcodes: ['06260771100107'],
  },
  {
    id: 'd-15',
    virtualCode: '50115',
    genericCode: 'EQP-SYR',
    irc: '1228601150009911',
    nameFa: 'سرنگ ۵ سی‌سی یکبار مصرف',
    nameEn: 'Disposable Syringe 5ml',
    category: 'Equipment',
    isGenericParent: false,
    warehouseId: 'wh-1',
    warehouseName: 'انبار مرکزی',
    quantityMax: 520,
    quantityMin: 5,
    packSize: 100,
    reorderPoint: 150,
    buyPrice: 4800,
    unitPrice: 6500,
    consumerPrice: 650000,
    expirDate: isoDaysFromNow(720),
    expirDateJalali: jalaliDaysFromNow(720),
    shomarehGhafaseh: 'E-03',
    barcodes: ['06260661100115'],
  },
  {
    id: 'd-16',
    virtualCode: '50240',
    genericCode: 'EQP-GLU',
    irc: '1228602400007721',
    nameFa: 'نوار تست قند خون اکیوچک (۵۰ عددی)',
    nameEn: 'Accu-Chek Test Strips 50s',
    category: 'Equipment',
    isGenericParent: false,
    warehouseId: 'wh-2',
    warehouseName: 'قفسه نسخه',
    quantityMax: 4,
    quantityMin: 4,
    packSize: 1,
    reorderPoint: 10,
    buyPrice: 420000,
    unitPrice: 495000,
    consumerPrice: 495000,
    expirDate: isoDaysFromNow(140),
    expirDateJalali: jalaliDaysFromNow(140),
    shomarehGhafaseh: 'E-09',
    barcodes: ['06260661100245'],
  },
];

function computeLine(drug: DrugItem, quantity: number): PrescriptionLineItem {
  const safeQty = Math.max(1, Math.round(quantity));
  const lineTotal = safeQty * drug.unitPrice;
  const technicalFeeApplied = drug.category === 'Pharmaceutical' && otcTechnicalFeePerDrug > 0;
  const technicalFeeAmount = technicalFeeApplied ? otcTechnicalFeePerDrug : 0;
  return {
    drugId: drug.id,
    virtualCode: drug.virtualCode,
    genericCode: drug.genericCode,
    nameFa: drug.nameFa,
    nameEn: drug.nameEn,
    category: drug.category,
    quantity: safeQty,
    unitPrice: drug.unitPrice,
    lineTotal,
    technicalFeeApplied,
    technicalFeeAmount,
  };
}

function makeSeedPrescription(
  id: string,
  number: string,
  patientName: string,
  source: 'mobile' | 'windows',
  hoursAgo: number,
  paymentMethod: PaymentMethod,
  discount: number,
  createdBy: string,
  itemsInput: { drugId: string; quantity: number }[]
): Prescription {
  const date = new Date(Date.now() - hoursAgo * 3600 * 1000);
  const items = itemsInput
    .map((inp) => {
      const drug = drugs.find((d) => d.id === inp.drugId);
      return drug ? computeLine(drug, inp.quantity) : null;
    })
    .filter((x): x is PrescriptionLineItem => x !== null);
  const itemsSubtotal = items.reduce((sum, i) => sum + i.lineTotal, 0);
  const technicalFeeTotal = items.reduce((sum, i) => sum + i.technicalFeeAmount, 0);
  const safeDiscount = Math.max(0, Math.min(itemsSubtotal, discount));
  return {
    id,
    number,
    type: 'OTC',
    patientName,
    source,
    createdAt: date.toISOString(),
    dateJalali: toJalaliString(date),
    timeLabel: toTimeLabel(date),
    items,
    itemsSubtotal,
    technicalFeeTotal,
    discount: safeDiscount,
    grandTotal: itemsSubtotal + technicalFeeTotal - safeDiscount,
    paymentMethod,
    paymentStatus: 'Paid',
    createdBy,
  };
}

export const prescriptions: Prescription[] = [
  makeSeedPrescription(
    'rx-1001',
    'OTC-1405-4812',
    'مریم احمدی',
    'windows',
    2,
    'POS',
    0,
    'سیستم ویندوزی - میز ۱',
    [
      { drugId: 'd-1', quantity: 20 },
      { drugId: 'd-2', quantity: 20 },
      { drugId: 'd-9', quantity: 1 },
    ]
  ),
  makeSeedPrescription(
    'rx-1002',
    'OTC-1405-4813',
    'حسین رضایی',
    'mobile',
    1,
    'Cash',
    5000,
    'دکتر سارا کریمی',
    [
      { drugId: 'd-5', quantity: 14 },
      { drugId: 'd-12', quantity: 1 },
    ]
  ),
  makeSeedPrescription(
    'rx-1003',
    'OTC-1405-4809',
    'زهرا محمدی',
    'windows',
    26,
    'POS',
    0,
    'سیستم ویندوزی - میز ۲',
    [
      { drugId: 'd-7', quantity: 1 },
      { drugId: 'd-16', quantity: 1 },
      { drugId: 'd-15', quantity: 5 },
    ]
  ),
  makeSeedPrescription(
    'rx-1004',
    'OTC-1405-4805',
    'مشتری آزاد',
    'windows',
    50,
    'Cash',
    0,
    'سیستم ویندوزی - میز ۱',
    [
      { drugId: 'd-10', quantity: 1 },
      { drugId: 'd-14', quantity: 1 },
      { drugId: 'd-13', quantity: 1 },
    ]
  ),
];

export const stocktakingSessions: StocktakingSession[] = [
  {
    id: 'st-1',
    title: 'انبارگردانی دوره‌ای قفسه نسخه',
    warehouseId: 'wh-2',
    warehouseName: 'قفسه نسخه',
    dateJalali: jalaliDaysFromNow(0),
    status: 'Active',
    records: [
      {
        id: 'str-1',
        drugId: 'd-2',
        drugNameFa: 'استامینوفن ۵۰۰ میلی‌گرم (قرص)',
        virtualCode: '10205',
        shomarehGhafaseh: 'A-03',
        systemQty: 380,
        countedQty: 376,
        discrepancy: -4,
        updatedAt: new Date().toISOString(),
        updatedBy: 'سیستم مرکزی',
      },
      {
        id: 'str-2',
        drugId: 'd-3',
        drugNameFa: 'متفورمین ۵۰۰ میلی‌گرم (قرص)',
        virtualCode: '10311',
        shomarehGhafaseh: 'B-08',
        systemQty: 30,
        countedQty: 30,
        discrepancy: 0,
        updatedAt: new Date().toISOString(),
        updatedBy: 'سیستم مرکزی',
      },
    ],
  },
  {
    id: 'st-2',
    title: 'کنترل زنجیره سرد یخچالی',
    warehouseId: 'wh-3',
    warehouseName: 'انبار یخچالی',
    dateJalali: jalaliDaysFromNow(-3),
    status: 'Active',
    records: [],
  },
];

function makeSeedFactor(
  id: string,
  factorNumber: string,
  distributorId: string,
  invoiceOffsetDays: number,
  dueOffsetDays: number,
  status: 'Settled' | 'Pending',
  itemsInput: {
    drugId: string;
    quantity: number;
    qtAward: number;
    buyPrice: number;
    consumerPrice: number;
    expirOffsetDays: number;
  }[]
): PurchaseFactor {
  const dist = distributors.find((d) => d.id === distributorId)!;
  const items: FactorItem[] = itemsInput.map((inp) => {
    const drug = drugs.find((d) => d.id === inp.drugId)!;
    return {
      drugId: drug.id,
      drugNameFa: drug.nameFa,
      virtualCode: drug.virtualCode,
      quantity: inp.quantity,
      qtAward: inp.qtAward,
      buyPrice: inp.buyPrice,
      consumerPrice: inp.consumerPrice,
      expirDate: isoDaysFromNow(inp.expirOffsetDays),
      expirDateJalali: jalaliDaysFromNow(inp.expirOffsetDays),
      lineTotal: inp.quantity * inp.buyPrice,
    };
  });
  return {
    id,
    factorNumber,
    distributorId: dist.id,
    distributorName: dist.name,
    invoiceDate: isoDaysFromNow(invoiceOffsetDays),
    invoiceDateJalali: jalaliDaysFromNow(invoiceOffsetDays),
    dueDate: isoDaysFromNow(dueOffsetDays),
    dueDateJalali: jalaliDaysFromNow(dueOffsetDays),
    totalAmount: items.reduce((s, i) => s + i.lineTotal, 0),
    totalAwardQty: items.reduce((s, i) => s + i.qtAward, 0),
    status,
    items,
    createdBy: 'مدیر داروخانه',
  };
}

export const factors: PurchaseFactor[] = [
  makeSeedFactor('fac-1', 'RZ-98421', 'dist-1', -12, 35, 'Pending', [
    { drugId: 'd-1', quantity: 50, qtAward: 5, buyPrice: 28000, consumerPrice: 36000, expirOffsetDays: 360 },
    { drugId: 'd-5', quantity: 30, qtAward: 3, buyPrice: 34000, consumerPrice: 44000, expirOffsetDays: 400 },
  ]),
  makeSeedFactor('fac-2', 'HJ-45210', 'dist-2', -8, 62, 'Pending', [
    { drugId: 'd-7', quantity: 20, qtAward: 0, buyPrice: 210000, consumerPrice: 245000, expirOffsetDays: 220 },
    { drugId: 'd-16', quantity: 10, qtAward: 1, buyPrice: 420000, consumerPrice: 495000, expirOffsetDays: 310 },
  ]),
  makeSeedFactor('fac-3', 'GH-77315', 'dist-3', -20, 18, 'Pending', [
    { drugId: 'd-9', quantity: 25, qtAward: 2, buyPrice: 115000, consumerPrice: 148000, expirOffsetDays: 500 },
    { drugId: 'd-12', quantity: 15, qtAward: 1, buyPrice: 320000, consumerPrice: 410000, expirOffsetDays: 480 },
  ]),
  makeSeedFactor('fac-4', 'DP-11208', 'dist-4', -40, -5, 'Settled', [
    { drugId: 'd-2', quantity: 100, qtAward: 10, buyPrice: 12000, consumerPrice: 16000, expirOffsetDays: 300 },
  ]),
];

export const barcodeMappingLogs: BarcodeMappingLog[] = [];

export function extractGtinOrCode(raw: string): string {
  const cleaned = raw.trim();
  // Support GS1 DataMatrix strings like (01)06260154600124(17)... or 0106260154600124...
  const parenMatch = cleaned.match(/\(01\)\s*(\d{8,14})/);
  if (parenMatch) return parenMatch[1];
  const gs1Match = cleaned.match(/^01(\d{14})/);
  if (gs1Match) return gs1Match[1];
  return cleaned;
}

export function searchDrugs(query: string, warehouseId?: string): DrugItem[] {
  const q = query.trim().toLowerCase();
  const normalizedBarcode = extractGtinOrCode(q);
  return drugs.filter((d) => {
    if (warehouseId && warehouseId !== 'all' && d.warehouseId !== warehouseId) {
      return false;
    }
    if (!q) return true;
    return (
      d.virtualCode.toLowerCase().includes(q) ||
      d.genericCode.toLowerCase().includes(q) ||
      d.irc.toLowerCase().includes(q) ||
      d.nameFa.toLowerCase().includes(q) ||
      d.nameEn.toLowerCase().includes(q) ||
      d.shomarehGhafaseh.toLowerCase().includes(q) ||
      d.barcodes.some((b) => b.toLowerCase().includes(q) || b.toLowerCase().includes(normalizedBarcode))
    );
  });
}

export function findDrugByBarcode(rawBarcode: string): DrugItem | undefined {
  const code = extractGtinOrCode(rawBarcode);
  const direct = drugs.find((d) =>
    d.barcodes.some((b) => b === rawBarcode.trim() || b === code)
  );
  if (direct) return direct;
  return drugs.find((d) => d.irc === code || d.virtualCode === code);
}

export function createPrescriptionRecord(input: {
  type: PrescriptionType;
  patientName?: string;
  paymentMethod: PaymentMethod;
  discount?: number;
  note?: string;
  items: { drugId: string; quantity: number }[];
  createdBy: string;
}): { prescription: Prescription } | { error: string; status: number } {
  if (input.type !== 'OTC') {
    return {
      error: 'در حال حاضر فقط ثبت نسخه فروش آزاد (OTC) فعال است.',
      status: 400,
    };
  }
  if (!Array.isArray(input.items) || input.items.length === 0) {
    return { error: 'لطفاً حداقل یک قلم به نسخه اضافه کنید.', status: 400 };
  }

  const lines: PrescriptionLineItem[] = [];
  for (const row of input.items) {
    const drug = drugs.find((d) => d.id === row.drugId);
    if (!drug) {
      return { error: 'یکی از اقلام انتخاب‌شده در سامانه یافت نشد.', status: 404 };
    }
    const qty = Math.round(Number(row.quantity));
    if (!Number.isFinite(qty) || qty <= 0 || qty > 10000) {
      return { error: `تعداد واردشده برای «${drug.nameFa}» نامعتبر است.`, status: 400 };
    }
    lines.push(computeLine(drug, qty));
  }

  // Deduct inventory atomically on the server
  for (const line of lines) {
    const drug = drugs.find((d) => d.id === line.drugId);
    if (drug) {
      drug.quantityMax -= line.quantity;
      drug.quantityMin = Math.floor(drug.quantityMax / Math.max(1, drug.packSize));
    }
  }

  const now = new Date();
  const itemsSubtotal = lines.reduce((sum, i) => sum + i.lineTotal, 0);
  const technicalFeeTotal = lines.reduce((sum, i) => sum + i.technicalFeeAmount, 0);
  const discountRaw = Number(input.discount ?? 0);
  const discount = Number.isFinite(discountRaw)
    ? Math.max(0, Math.min(itemsSubtotal + technicalFeeTotal, Math.round(discountRaw)))
    : 0;

  const seq = 4814 + prescriptions.length;
  const rx: Prescription = {
    id: `rx-${crypto.randomUUID()}`,
    number: `OTC-1405-${seq}`,
    type: 'OTC',
    patientName: input.patientName?.trim() || 'مشتری آزاد',
    source: 'mobile',
    createdAt: now.toISOString(),
    dateJalali: toJalaliString(now),
    timeLabel: toTimeLabel(now),
    items: lines,
    itemsSubtotal,
    technicalFeeTotal,
    discount,
    grandTotal: itemsSubtotal + technicalFeeTotal - discount,
    paymentMethod:
      input.paymentMethod === 'Cash' ||
      input.paymentMethod === 'POS' ||
      input.paymentMethod === 'Mixed'
        ? input.paymentMethod
        : 'POS',
    paymentStatus: 'Paid',
    createdBy: input.createdBy,
    note: input.note?.trim() || undefined,
  };

  prescriptions.unshift(rx);
  return { prescription: rx };
}

export function createStocktakingSessionRecord(
  title: string,
  warehouseId: string
): { session: StocktakingSession } | { error: string; status: number } {
  const wh = warehouses.find((w) => w.id === warehouseId);
  if (!wh) {
    return { error: 'انبار انتخاب‌شده معتبر نیست.', status: 400 };
  }
  const cleanTitle = title.trim();
  if (!cleanTitle) {
    return { error: 'عنوان جلسه انبارگردانی را وارد کنید.', status: 400 };
  }
  const session: StocktakingSession = {
    id: `st-${crypto.randomUUID()}`,
    title: cleanTitle,
    warehouseId: wh.id,
    warehouseName: wh.name,
    dateJalali: jalaliDaysFromNow(0),
    status: 'Active',
    records: [],
  };
  stocktakingSessions.unshift(session);
  return { session };
}

export function saveStocktakingCount(
  sessionId: string,
  drugId: string,
  countedQtyRaw: number,
  updatedBy: string
): { session: StocktakingSession } | { error: string; status: number } {
  const session = stocktakingSessions.find((s) => s.id === sessionId);
  if (!session) return { error: 'جلسه انبارگردانی یافت نشد.', status: 404 };
  const drug = drugs.find((d) => d.id === drugId);
  if (!drug) return { error: 'کالا یافت نشد.', status: 404 };

  const countedQty = Math.round(Number(countedQtyRaw));
  if (!Number.isFinite(countedQty) || countedQty < 0 || countedQty > 1000000) {
    return { error: 'تعداد شمارش‌شده باید عدد صحیح نامنفی باشد.', status: 400 };
  }

  const discrepancy = countedQty - drug.quantityMax;
  const existing = session.records.find((r) => r.drugId === drug.id);
  if (existing) {
    existing.systemQty = drug.quantityMax;
    existing.countedQty = countedQty;
    existing.discrepancy = discrepancy;
    existing.updatedAt = new Date().toISOString();
    existing.updatedBy = updatedBy;
  } else {
    session.records.unshift({
      id: `str-${crypto.randomUUID()}`,
      drugId: drug.id,
      drugNameFa: drug.nameFa,
      virtualCode: drug.virtualCode,
      shomarehGhafaseh: drug.shomarehGhafaseh,
      systemQty: drug.quantityMax,
      countedQty,
      discrepancy,
      updatedAt: new Date().toISOString(),
      updatedBy,
    });
  }
  return { session };
}

export function createPurchaseFactorRecord(input: {
  factorNumber: string;
  distributorId: string;
  invoiceDate: string;
  dueDate: string;
  items: {
    drugId: string;
    quantity: number;
    qtAward: number;
    buyPrice: number;
    consumerPrice: number;
    expirDate: string;
  }[];
  createdBy: string;
}): { factor: PurchaseFactor } | { error: string; status: number } {
  const dist = distributors.find((d) => d.id === input.distributorId);
  if (!dist) return { error: 'شرکت پخش انتخاب‌شده معتبر نیست.', status: 400 };
  const factorNumber = input.factorNumber.trim();
  if (!factorNumber) return { error: 'شماره فاکتور را وارد کنید.', status: 400 };
  if (!Array.isArray(input.items) || input.items.length === 0) {
    return { error: 'حداقل یک قلم برای فاکتور اضافه کنید.', status: 400 };
  }

  const parsedInvoice = new Date(input.invoiceDate || Date.now());
  const parsedDue = new Date(input.dueDate || Date.now() + 30 * 86400000);
  if (Number.isNaN(parsedInvoice.getTime()) || Number.isNaN(parsedDue.getTime())) {
    return { error: 'تاریخ فاکتور یا سررسید نامعتبر است.', status: 400 };
  }

  const factorItems: FactorItem[] = [];
  for (const row of input.items) {
    const drug = drugs.find((d) => d.id === row.drugId);
    if (!drug) return { error: 'کالای انتخاب‌شده در فاکتور یافت نشد.', status: 404 };
    const quantity = Math.round(Number(row.quantity));
    const qtAward = Math.max(0, Math.round(Number(row.qtAward || 0)));
    const buyPrice = Math.max(0, Math.round(Number(row.buyPrice || drug.buyPrice)));
    const consumerPrice = Math.max(0, Math.round(Number(row.consumerPrice || drug.consumerPrice)));
    if (!Number.isFinite(quantity) || quantity <= 0) {
      return { error: `تعداد نامعتبر برای «${drug.nameFa}»`, status: 400 };
    }
    const expDate = new Date(row.expirDate || drug.expirDate);
    const expIso = Number.isNaN(expDate.getTime()) ? drug.expirDate : expDate.toISOString().slice(0, 10);
    const expJalali = Number.isNaN(expDate.getTime()) ? drug.expirDateJalali : toJalaliString(expDate);

    // Update stock & prices in central inventory
    drug.quantityMax += (quantity + qtAward) * Math.max(1, drug.packSize);
    drug.quantityMin = Math.floor(drug.quantityMax / Math.max(1, drug.packSize));
    drug.buyPrice = buyPrice;
    drug.consumerPrice = consumerPrice;
    if (expIso < drug.expirDate || drug.quantityMax <= 0) {
      drug.expirDate = expIso;
      drug.expirDateJalali = expJalali;
    }

    factorItems.push({
      drugId: drug.id,
      drugNameFa: drug.nameFa,
      virtualCode: drug.virtualCode,
      quantity,
      qtAward,
      buyPrice,
      consumerPrice,
      expirDate: expIso,
      expirDateJalali: expJalali,
      lineTotal: quantity * buyPrice,
    });
  }

  const newFactor: PurchaseFactor = {
    id: `fac-${crypto.randomUUID()}`,
    factorNumber,
    distributorId: dist.id,
    distributorName: dist.name,
    invoiceDate: parsedInvoice.toISOString().slice(0, 10),
    invoiceDateJalali: toJalaliString(parsedInvoice),
    dueDate: parsedDue.toISOString().slice(0, 10),
    dueDateJalali: toJalaliString(parsedDue),
    totalAmount: factorItems.reduce((s, i) => s + i.lineTotal, 0),
    totalAwardQty: factorItems.reduce((s, i) => s + i.qtAward, 0),
    status: 'Pending',
    items: factorItems,
    createdBy: input.createdBy,
  };

  factors.unshift(newFactor);
  return { factor: newFactor };
}

export function mapUnknownBarcode(input: {
  barcode: string;
  mappingType: 'generic_parent' | 'standalone_brand';
  targetDrugId?: string;
  newBrand?: {
    nameFa: string;
    nameEn?: string;
    category: ProductCategory;
    warehouseId?: string;
    unitPrice?: number;
    shomarehGhafaseh?: string;
  };
  mappedBy: string;
}): { drug: DrugItem; log: BarcodeMappingLog } | { error: string; status: number } {
  const code = extractGtinOrCode(input.barcode);
  if (!code || code.length < 4 || code.length > 64) {
    return { error: 'کد بارکد نامعتبر است.', status: 400 };
  }

  let targetDrug: DrugItem | undefined;

  if (input.mappingType === 'generic_parent') {
    targetDrug = drugs.find((d) => d.id === input.targetDrugId);
    if (!targetDrug) {
      return { error: 'داروی ژنریک مادر انتخاب‌شده یافت نشد.', status: 404 };
    }
    if (!targetDrug.barcodes.includes(code)) {
      targetDrug.barcodes.push(code);
    }
  } else {
    if (input.targetDrugId) {
      targetDrug = drugs.find((d) => d.id === input.targetDrugId);
      if (!targetDrug) {
        return { error: 'برند انتخاب‌شده یافت نشد.', status: 404 };
      }
      if (!targetDrug.barcodes.includes(code)) {
        targetDrug.barcodes.push(code);
      }
    } else if (input.newBrand?.nameFa?.trim()) {
      const cat: ProductCategory =
        input.newBrand.category === 'Supplement' ||
        input.newBrand.category === 'Cosmetic' ||
        input.newBrand.category === 'Hygiene' ||
        input.newBrand.category === 'Equipment' ||
        input.newBrand.category === 'Pharmaceutical'
          ? input.newBrand.category
          : 'Supplement';
      const wh = warehouses.find((w) => w.id === input.newBrand?.warehouseId) ?? warehouses[3];
      const price = Math.max(0, Math.round(Number(input.newBrand.unitPrice || 0)));
      const newDrug: DrugItem = {
        id: `d-${crypto.randomUUID().slice(0, 8)}`,
        virtualCode: String(60000 + drugs.length + 1),
        genericCode: `BRD-${drugs.length + 1}`,
        irc: code,
        nameFa: input.newBrand.nameFa.trim(),
        nameEn: input.newBrand.nameEn?.trim() || input.newBrand.nameFa.trim(),
        category: cat,
        isGenericParent: false,
        warehouseId: wh.id,
        warehouseName: wh.name,
        quantityMax: 0,
        quantityMin: 0,
        packSize: 1,
        reorderPoint: 5,
        buyPrice: Math.round(price * 0.8),
        unitPrice: price,
        consumerPrice: price,
        expirDate: isoDaysFromNow(365),
        expirDateJalali: jalaliDaysFromNow(365),
        shomarehGhafaseh: input.newBrand.shomarehGhafaseh?.trim() || 'NEW-01',
        barcodes: [code],
      };
      drugs.unshift(newDrug);
      targetDrug = newDrug;
    } else {
      return { error: 'لطفاً برند موجود را انتخاب کنید یا نام برند جدید را وارد نمایید.', status: 400 };
    }
  }

  const log: BarcodeMappingLog = {
    id: `bm-${crypto.randomUUID()}`,
    barcode: code,
    mappingType: input.mappingType,
    targetDrugId: targetDrug.id,
    targetDrugNameFa: targetDrug.nameFa,
    mappedBy: input.mappedBy,
    mappedAtJalali: `${toJalaliString(new Date())} - ${toTimeLabel(new Date())}`,
  };
  barcodeMappingLogs.unshift(log);

  return { drug: targetDrug, log };
}

export function getDashboardSummary(): DashboardSummary {
  const todayIso = new Date().toISOString().slice(0, 10);
  const nearExpiry = getNearExpiryReport(90);
  const lowStock = getLowStockReport();
  const todayRx = prescriptions.filter((rx) => rx.createdAt.slice(0, 10) === todayIso);

  return {
    pharmacyName: PHARMACY_NAME,
    otcTechnicalFeePerDrug,
    totalProducts: drugs.length,
    totalUnitsInStock: drugs.reduce((s, d) => s + Math.max(0, d.quantityMax), 0),
    nearExpiryCount: nearExpiry.length,
    lowOrNegativeStockCount: lowStock.length,
    todaySalesCount: todayRx.length,
    todaySalesTotal: todayRx.reduce((s, rx) => s + rx.grandTotal, 0),
    todayTechnicalFeeTotal: todayRx.reduce((s, rx) => s + rx.technicalFeeTotal, 0),
    activeStocktakingCount: stocktakingSessions.filter((s) => s.status === 'Active').length,
    pendingFactorsCount: factors.filter((f) => f.status === 'Pending').length,
    recentPrescriptions: prescriptions.slice(0, 4),
  };
}

export function getNearExpiryReport(withinDays = 90): NearExpiryRow[] {
  const todayIso = new Date().toISOString().slice(0, 10);
  return drugs
    .map((d) => {
      const daysRemaining = daysBetween(todayIso, d.expirDate);
      return {
        id: d.id,
        virtualCode: d.virtualCode,
        nameFa: d.nameFa,
        category: d.category,
        warehouseName: d.warehouseName,
        shomarehGhafaseh: d.shomarehGhafaseh,
        quantityMax: d.quantityMax,
        quantityMin: d.quantityMin,
        expirDateJalali: d.expirDateJalali,
        daysRemaining,
        stockValue: Math.max(0, d.quantityMax) * d.unitPrice,
      };
    })
    .filter((r) => r.daysRemaining <= withinDays)
    .sort((a, b) => a.daysRemaining - b.daysRemaining);
}

export function getLowStockReport(): LowStockRow[] {
  return drugs
    .filter((d) => d.quantityMax <= d.reorderPoint)
    .map((d) => ({
      id: d.id,
      virtualCode: d.virtualCode,
      nameFa: d.nameFa,
      category: d.category,
      warehouseName: d.warehouseName,
      shomarehGhafaseh: d.shomarehGhafaseh,
      quantityMax: d.quantityMax,
      reorderPoint: d.reorderPoint,
      deficit: d.reorderPoint - d.quantityMax,
      isNegative: d.quantityMax < 0,
    }))
    .sort((a, b) => a.quantityMax - b.quantityMax);
}

export function getFactorWeightedDueReport(): FactorWeightedDueReport {
  const todayIso = new Date().toISOString().slice(0, 10);
  const pending = factors.filter((f) => f.status === 'Pending');
  const totalPendingAmount = pending.reduce((s, f) => s + f.totalAmount, 0);

  let weightedSum = 0;
  const rows = pending.map((f) => {
    const daysUntilDue = daysBetween(todayIso, f.dueDate);
    weightedSum += f.totalAmount * daysUntilDue;
    return {
      factorNumber: f.factorNumber,
      distributorName: f.distributorName,
      invoiceDateJalali: f.invoiceDateJalali,
      dueDateJalali: f.dueDateJalali,
      daysUntilDue,
      totalAmount: f.totalAmount,
      weightPercent: totalPendingAmount > 0 ? Math.round((f.totalAmount / totalPendingAmount) * 1000) / 10 : 0,
    };
  });

  const weightedDaysFromBase =
    totalPendingAmount > 0 ? Math.round(weightedSum / totalPendingAmount) : 0;

  return {
    baseDateJalali: toJalaliString(new Date()),
    weightedDaysFromBase,
    weightedDueDateJalali: jalaliDaysFromNow(weightedDaysFromBase),
    totalPendingAmount,
    factors: rows.sort((a, b) => a.daysUntilDue - b.daysUntilDue),
  };
}

export function getCategorySalesReport(): CategorySalesRow[] {
  const map = new Map<
    ProductCategory,
    { itemCount: number; unitsSold: number; grossSales: number; technicalFeeTotal: number }
  >();
  const allCategories: ProductCategory[] = [
    'Pharmaceutical',
    'Supplement',
    'Cosmetic',
    'Hygiene',
    'Equipment',
  ];
  for (const cat of allCategories) {
    map.set(cat, { itemCount: 0, unitsSold: 0, grossSales: 0, technicalFeeTotal: 0 });
  }

  for (const rx of prescriptions) {
    for (const line of rx.items) {
      const bucket = map.get(line.category);
      if (!bucket) continue;
      bucket.itemCount += 1;
      bucket.unitsSold += line.quantity;
      bucket.grossSales += line.lineTotal;
      bucket.technicalFeeTotal += line.technicalFeeAmount;
    }
  }

  const totalRevenue = Array.from(map.values()).reduce(
    (s, b) => s + b.grossSales + b.technicalFeeTotal,
    0
  );

  return allCategories.map((cat) => {
    const b = map.get(cat)!;
    const catTotal = b.grossSales + b.technicalFeeTotal;
    return {
      category: cat,
      categoryLabel: CATEGORY_LABELS[cat],
      itemCount: b.itemCount,
      unitsSold: b.unitsSold,
      grossSales: b.grossSales,
      technicalFeeTotal: b.technicalFeeTotal,
      sharePercent: totalRevenue > 0 ? Math.round((catTotal / totalRevenue) * 1000) / 10 : 0,
    };
  });
}
