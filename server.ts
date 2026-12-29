import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import {
  authenticateUser,
  claimInitialAdmin,
  createStaffUser,
  isSetupNeeded,
  listUsers,
  requireAuth,
  type AuthedRequest,
} from './server/auth.ts';
import {
  barcodeMappingLogs,
  createPrescriptionRecord,
  createPurchaseFactorRecord,
  createStocktakingSessionRecord,
  distributors,
  drugs,
  factors,
  findDrugByBarcode,
  getCategorySalesReport,
  getDashboardSummary,
  getFactorWeightedDueReport,
  getLowStockReport,
  getNearExpiryReport,
  getPharmacyName,
  mapUnknownBarcode,
  otcTechnicalFeePerDrug,
  prescriptions,
  saveStocktakingCount,
  searchDrugs,
  setOtcTechnicalFee,
  stocktakingSessions,
  warehouses,
} from './server/store.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));

// Security headers (no X-Frame-Options so AI Studio preview iframe works seamlessly)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Public health & auth status
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', version: '1.0.0', pharmacyName: getPharmacyName() });
});

app.get('/api/auth/status', (_req, res) => {
  res.json({
    needsSetup: isSetupNeeded(),
    pharmacyName: getPharmacyName(),
    version: '1.0.0',
  });
});

app.post('/api/auth/setup', (req, res) => {
  const { username, fullName, password } = req.body ?? {};
  const result = claimInitialAdmin(
    String(username ?? ''),
    String(fullName ?? ''),
    String(password ?? '')
  );
  if ('error' in result) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.status(201).json({
    user: result.user,
    token: result.token,
    pharmacyName: getPharmacyName(),
  });
});

app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body ?? {};
  const result = authenticateUser(String(username ?? ''), String(password ?? ''));
  if ('error' in result) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.json({
    user: result.user,
    token: result.token,
    pharmacyName: getPharmacyName(),
  });
});

// Protected routes
app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
  res.json({
    user: req.user,
    pharmacyName: getPharmacyName(),
    otcTechnicalFeePerDrug,
    version: '1.0.0',
  });
});

app.get('/api/settings', requireAuth, (_req, res) => {
  res.json({
    pharmacyName: getPharmacyName(),
    otcTechnicalFeePerDrug,
    version: '1.0.0',
    users: listUsers(),
  });
});

app.put('/api/settings', requireAuth, (req: AuthedRequest, res) => {
  if (req.user?.role !== 'admin') {
    res.status(403).json({ error: 'فقط مدیر داروخانه مجاز به تغییر تنظیمات است.' });
    return;
  }
  const fee = Number(req.body?.otcTechnicalFeePerDrug);
  if (!Number.isFinite(fee) || fee < 0) {
    res.status(400).json({ error: 'مبلغ حق فنی نامعتبر است.' });
    return;
  }
  const updated = setOtcTechnicalFee(fee);
  res.json({ otcTechnicalFeePerDrug: updated });
});

app.post('/api/settings/users', requireAuth, (req: AuthedRequest, res) => {
  if (req.user?.role !== 'admin') {
    res.status(403).json({ error: 'فقط مدیر داروخانه مجاز به افزودن کاربر جدید است.' });
    return;
  }
  const { username, fullName, password, role } = req.body ?? {};
  const result = createStaffUser(
    String(username ?? ''),
    String(fullName ?? ''),
    String(password ?? ''),
    String(role ?? 'technician')
  );
  if ('error' in result) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.status(201).json({ user: result.user });
});

app.get('/api/dashboard', requireAuth, (_req, res) => {
  res.json(getDashboardSummary());
});

app.get('/api/warehouses', requireAuth, (_req, res) => {
  res.json({ warehouses });
});

app.get('/api/distributors', requireAuth, (_req, res) => {
  res.json({ distributors });
});

app.get('/api/drugs', requireAuth, (req, res) => {
  const query = String(req.query.q ?? '');
  const warehouseId = String(req.query.warehouseId ?? 'all');
  const results = searchDrugs(query, warehouseId);
  res.json({ drugs: results, otcTechnicalFeePerDrug });
});

app.get('/api/barcodes/lookup', requireAuth, (req, res) => {
  const code = String(req.query.code ?? '').trim();
  if (!code) {
    res.status(400).json({ error: 'کد بارکد ارسال نشده است.' });
    return;
  }
  const found = findDrugByBarcode(code);
  if (!found) {
    res.json({ found: false, barcode: code });
    return;
  }
  res.json({ found: true, barcode: code, drug: found });
});

app.get('/api/barcodes/logs', requireAuth, (_req, res) => {
  res.json({ logs: barcodeMappingLogs, genericParents: drugs.filter((d) => d.isGenericParent) });
});

app.post('/api/barcodes/map', requireAuth, (req: AuthedRequest, res) => {
  const result = mapUnknownBarcode({
    barcode: String(req.body?.barcode ?? ''),
    mappingType:
      req.body?.mappingType === 'generic_parent' ? 'generic_parent' : 'standalone_brand',
    targetDrugId: req.body?.targetDrugId ? String(req.body.targetDrugId) : undefined,
    newBrand: req.body?.newBrand,
    mappedBy: req.user?.fullName || req.user?.username || 'کاربر',
  });
  if ('error' in result) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.status(201).json(result);
});

app.get('/api/prescriptions', requireAuth, (req, res) => {
  const q = String(req.query.q ?? '').trim().toLowerCase();
  const type = String(req.query.type ?? 'all');
  const dateFilter = String(req.query.date ?? '').trim();

  const filtered = prescriptions.filter((rx) => {
    if (type !== 'all' && rx.type !== type) return false;
    if (dateFilter && rx.dateJalali !== dateFilter && rx.createdAt.slice(0, 10) !== dateFilter) {
      return false;
    }
    if (!q) return true;
    return (
      rx.number.toLowerCase().includes(q) ||
      rx.patientName.toLowerCase().includes(q) ||
      rx.items.some((i) => i.nameFa.toLowerCase().includes(q))
    );
  });

  res.json({ prescriptions: filtered });
});

app.post('/api/prescriptions', requireAuth, (req: AuthedRequest, res) => {
  const result = createPrescriptionRecord({
    type: req.body?.type ?? 'OTC',
    patientName: req.body?.patientName,
    paymentMethod: req.body?.paymentMethod ?? 'POS',
    discount: req.body?.discount,
    note: req.body?.note,
    items: req.body?.items ?? [],
    createdBy: req.user?.fullName || req.user?.username || 'کاربر',
  });
  if ('error' in result) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.status(201).json(result);
});

app.get('/api/stocktaking/sessions', requireAuth, (_req, res) => {
  res.json({ sessions: stocktakingSessions });
});

app.post('/api/stocktaking/sessions', requireAuth, (req, res) => {
  const result = createStocktakingSessionRecord(
    String(req.body?.title ?? ''),
    String(req.body?.warehouseId ?? '')
  );
  if ('error' in result) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.status(201).json(result);
});

app.post('/api/stocktaking/sessions/:sessionId/count', requireAuth, (req: AuthedRequest, res) => {
  const result = saveStocktakingCount(
    String(req.params.sessionId),
    String(req.body?.drugId ?? ''),
    Number(req.body?.countedQty),
    req.user?.fullName || req.user?.username || 'کاربر'
  );
  if ('error' in result) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.json(result);
});

app.get('/api/factors', requireAuth, (_req, res) => {
  res.json({ factors, distributors });
});

app.post('/api/factors', requireAuth, (req: AuthedRequest, res) => {
  const result = createPurchaseFactorRecord({
    factorNumber: String(req.body?.factorNumber ?? ''),
    distributorId: String(req.body?.distributorId ?? ''),
    invoiceDate: String(req.body?.invoiceDate ?? ''),
    dueDate: String(req.body?.dueDate ?? ''),
    items: req.body?.items ?? [],
    createdBy: req.user?.fullName || req.user?.username || 'کاربر',
  });
  if ('error' in result) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.status(201).json(result);
});

app.get('/api/reports/near-expiry', requireAuth, (req, res) => {
  const days = Math.max(1, Math.min(730, Number(req.query.days ?? 90) || 90));
  res.json({ rows: getNearExpiryReport(days), withinDays: days });
});

app.get('/api/reports/low-stock', requireAuth, (_req, res) => {
  res.json({ rows: getLowStockReport() });
});

app.get('/api/reports/factor-due', requireAuth, (_req, res) => {
  res.json(getFactorWeightedDueReport());
});

app.get('/api/reports/sales-by-category', requireAuth, (_req, res) => {
  res.json({ rows: getCategorySalesReport() });
});

// Unknown API route handler
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'مسیر API درخواستی یافت نشد.' });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Anbarify server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
