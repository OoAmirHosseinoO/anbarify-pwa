import type {
  AuthUser,
  BarcodeMappingLog,
  CategorySalesRow,
  DashboardSummary,
  Distributor,
  DrugItem,
  FactorWeightedDueReport,
  LowStockRow,
  NearExpiryRow,
  PaymentMethod,
  Prescription,
  PrescriptionType,
  ProductCategory,
  PurchaseFactor,
  StocktakingSession,
  UserRole,
  Warehouse,
} from '../types/pharmacy';

// Strictly in-memory session token: zero localStorage / sessionStorage / IndexedDB persistence.
let authToken: string | null = null;
let onUnauthorizedCallback: (() => void) | null = null;

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/$/, '');

export function setAuthToken(token: string | null): void {
  authToken = token;
}

export function getAuthToken(): string | null {
  return authToken;
}

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  onUnauthorizedCallback = handler;
}

export class ApiError extends Error {
  status: number;
  isNetworkError: boolean;

  constructor(message: string, status = 0, isNetworkError = false) {
    super(message);
    this.status = status;
    this.isNetworkError = isNetworkError;
  }
}

async function request<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
    body?: unknown;
    skipAuth?: boolean;
    idempotencyKey?: string;
  } = {}
): Promise<T> {
  const url = `${API_BASE}${path}`;
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (!options.skipAuth && authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }
  if (options.idempotencyKey) {
    headers['Idempotency-Key'] = options.idempotencyKey;
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method: options.method ?? 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      cache: 'no-store',
    });
  } catch {
    throw new ApiError('اتصال به سرور مرکزی برقرار نشد.', 0, true);
  }

  let data: Record<string, unknown> | null = null;
  try {
    data = (await response.json()) as Record<string, unknown>;
  } catch {
    data = null;
  }

  if (response.status === 401 && !options.skipAuth) {
    onUnauthorizedCallback?.();
  }

  if (!response.ok) {
    const msg =
      typeof data?.error === 'string'
        ? data.error
        : 'خطا در ارتباط با سرور مرکزی داروخانه.';
    throw new ApiError(msg, response.status, false);
  }

  return data as T;
}

export const api = {
  authStatus: () =>
    request<{ needsSetup: boolean; pharmacyName: string; version: string }>(
      '/api/auth/status',
      { skipAuth: true }
    ),

  setupAdmin: (payload: { username: string; fullName: string; password: string }) =>
    request<{ user: AuthUser; token: string; pharmacyName: string }>('/api/auth/setup', {
      method: 'POST',
      body: payload,
      skipAuth: true,
    }),

  login: (payload: { username: string; password: string }) =>
    request<{ user: AuthUser; token: string; pharmacyName: string }>('/api/auth/login', {
      method: 'POST',
      body: payload,
      skipAuth: true,
    }),

  me: () =>
    request<{
      user: AuthUser;
      pharmacyName: string;
      otcTechnicalFeePerDrug: number;
      version: string;
    }>('/api/auth/me'),

  getSettings: () =>
    request<{
      pharmacyName: string;
      otcTechnicalFeePerDrug: number;
      version: string;
      users: AuthUser[];
    }>('/api/settings'),

  updateTechnicalFee: (otcTechnicalFeePerDrug: number) =>
    request<{ otcTechnicalFeePerDrug: number }>('/api/settings', {
      method: 'PUT',
      body: { otcTechnicalFeePerDrug },
    }),

  createStaffUser: (payload: {
    username: string;
    fullName: string;
    password: string;
    role: UserRole;
  }) =>
    request<{ user: AuthUser }>('/api/settings/users', {
      method: 'POST',
      body: payload,
    }),

  dashboard: () => request<DashboardSummary>('/api/dashboard'),

  warehouses: () => request<{ warehouses: Warehouse[] }>('/api/warehouses'),

  distributors: () => request<{ distributors: Distributor[] }>('/api/distributors'),

  drugs: (q = '', warehouseId = 'all') => {
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (warehouseId && warehouseId !== 'all') params.set('warehouseId', warehouseId);
    const qs = params.toString();
    return request<{ drugs: DrugItem[]; otcTechnicalFeePerDrug: number }>(
      `/api/drugs${qs ? `?${qs}` : ''}`
    );
  },

  lookupBarcode: (code: string) =>
    request<{ found: boolean; barcode: string; drug?: DrugItem }>(
      `/api/barcodes/lookup?code=${encodeURIComponent(code)}`
    ),

  barcodeLogs: () =>
    request<{ logs: BarcodeMappingLog[]; genericParents: DrugItem[] }>('/api/barcodes/logs'),

  mapBarcode: (
    payload: {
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
    },
    idempotencyKey: string = crypto.randomUUID()
  ) =>
    request<{ drug: DrugItem; log: BarcodeMappingLog }>('/api/barcodes/map', {
      method: 'POST',
      body: payload,
      idempotencyKey,
    }),

  prescriptions: (params: { q?: string; type?: string; date?: string } = {}) => {
    const sp = new URLSearchParams();
    if (params.q?.trim()) sp.set('q', params.q.trim());
    if (params.type && params.type !== 'all') sp.set('type', params.type);
    if (params.date?.trim()) sp.set('date', params.date.trim());
    const qs = sp.toString();
    return request<{ prescriptions: Prescription[] }>(
      `/api/prescriptions${qs ? `?${qs}` : ''}`
    );
  },

  createPrescription: (
    payload: {
      type: PrescriptionType;
      patientName?: string;
      paymentMethod: PaymentMethod;
      discount?: number;
      note?: string;
      items: { drugId: string; quantity: number }[];
    },
    idempotencyKey: string = crypto.randomUUID()
  ) =>
    request<{ prescription: Prescription }>('/api/prescriptions', {
      method: 'POST',
      body: payload,
      idempotencyKey,
    }),

  stocktakingSessions: () =>
    request<{ sessions: StocktakingSession[] }>('/api/stocktaking/sessions'),

  createStocktakingSession: (payload: { title: string; warehouseId: string }) =>
    request<{ session: StocktakingSession }>('/api/stocktaking/sessions', {
      method: 'POST',
      body: payload,
    }),

  saveStocktakingCount: (
    sessionId: string,
    payload: { drugId: string; countedQty: number },
    idempotencyKey: string = crypto.randomUUID()
  ) =>
    request<{ session: StocktakingSession }>(
      `/api/stocktaking/sessions/${encodeURIComponent(sessionId)}/count`,
      {
        method: 'POST',
        body: payload,
        idempotencyKey,
      }
    ),

  factors: () => request<{ factors: PurchaseFactor[]; distributors: Distributor[] }>('/api/factors'),

  createFactor: (
    payload: {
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
    },
    idempotencyKey: string = crypto.randomUUID()
  ) =>
    request<{ factor: PurchaseFactor }>('/api/factors', {
      method: 'POST',
      body: payload,
      idempotencyKey,
    }),

  nearExpiryReport: (days = 90) =>
    request<{ rows: NearExpiryRow[]; withinDays: number }>(
      `/api/reports/near-expiry?days=${encodeURIComponent(String(days))}`
    ),

  lowStockReport: () => request<{ rows: LowStockRow[] }>('/api/reports/low-stock'),

  factorDueReport: () => request<FactorWeightedDueReport>('/api/reports/factor-due'),

  salesByCategoryReport: () =>
    request<{ rows: CategorySalesRow[] }>('/api/reports/sales-by-category'),

  sendRaw: (
    endpoint: string,
    method: 'POST' | 'PUT',
    payload: unknown,
    idempotencyKey: string = crypto.randomUUID()
  ) =>
    request<unknown>(endpoint, { method, body: payload, idempotencyKey }),
};
