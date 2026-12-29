import { useCallback, useEffect, useState } from 'react';
import type {
  AppScreen,
  AuthUser,
  DashboardSummary,
  Distributor,
  DrugItem,
  OfflineQueueItem,
  PaymentMethod,
  Prescription,
  PrescriptionType,
  PurchaseFactor,
  StocktakingSession,
  Warehouse,
} from './types/pharmacy';
import { api, ApiError, setAuthToken, setUnauthorizedHandler } from './services/api';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { AppShell } from './components/AppShell';
import { BarcodeMappingModal } from './components/BarcodeMappingModal';
import { LoginScreen } from './screens/LoginScreen';
import { DashboardScreen } from './screens/DashboardScreen';
import { NewPrescriptionScreen } from './screens/NewPrescriptionScreen';
import { PrescriptionsListScreen } from './screens/PrescriptionsListScreen';
import { InventoryScreen } from './screens/InventoryScreen';
import { StocktakingScreen } from './screens/StocktakingScreen';
import { InvoicesScreen } from './screens/InvoicesScreen';
import { ReportsScreen } from './screens/ReportsScreen';
import { BarcodeMappingScreen } from './screens/BarcodeMappingScreen';
import { SettingsScreen } from './screens/SettingsScreen';

interface ToastState {
  message: string;
  tone: 'success' | 'warning' | 'error';
}

export default function App() {
  const isOnline = useOnlineStatus();

  // Auth & boot state (kept strictly in memory)
  const [bootLoading, setBootLoading] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [pharmacyName, setPharmacyName] = useState('داروخانه شبانه‌روزی دکتر رازی');
  const [user, setUser] = useState<AuthUser | null>(null);
  const [activeScreen, setActiveScreen] = useState<AppScreen>('dashboard');

  // Central API data state (zero phone storage)
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [drugs, setDrugs] = useState<DrugItem[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [distributors, setDistributors] = useState<Distributor[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [sessions, setSessions] = useState<StocktakingSession[]>([]);
  const [factors, setFactors] = useState<PurchaseFactor[]>([]);
  const [otcTechnicalFee, setOtcTechnicalFee] = useState(15000);
  const [loadingData, setLoadingData] = useState(false);
  const [mappingRefreshKey, setMappingRefreshKey] = useState(0);

  // In-memory offline pending queue
  const [offlineQueue, setOfflineQueue] = useState<OfflineQueueItem[]>([]);
  const [syncingQueue, setSyncingQueue] = useState(false);

  // Unknown barcode mapping modal state
  const [unknownBarcode, setUnknownBarcode] = useState<string | null>(null);
  const [barcodeResolveCallback, setBarcodeResolveCallback] = useState<
    ((drug: DrugItem) => void) | null
  >(null);

  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = useCallback((message: string, tone: ToastState['tone'] = 'success') => {
    setToast({ message, tone });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3200);
  }, []);

  const handleLogout = useCallback(() => {
    setAuthToken(null);
    setUser(null);
    setSummary(null);
    setDrugs([]);
    setPrescriptions([]);
    setSessions([]);
    setFactors([]);
    setOfflineQueue([]);
    setActiveScreen('dashboard');
    void api
      .authStatus()
      .then((res) => {
        setNeedsSetup(res.needsSetup);
        setPharmacyName(res.pharmacyName);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      handleLogout();
      showToast('اعتبار نشست منقضی شد. لطفاً دوباره وارد شوید.', 'warning');
    });
    return () => setUnauthorizedHandler(null);
  }, [handleLogout, showToast]);

  // Initial server health / auth status check
  useEffect(() => {
    let active = true;
    const boot = async () => {
      try {
        const status = await api.authStatus();
        if (!active) return;
        setNeedsSetup(status.needsSetup);
        setPharmacyName(status.pharmacyName);
      } catch {
        // Keep defaults gracefully if temporarily unreachable
      } finally {
        if (active) setBootLoading(false);
      }
    };
    void boot();
    return () => {
      active = false;
    };
  }, []);

  const refreshAll = useCallback(async () => {
    setLoadingData(true);
    try {
      const [dashRes, drugsRes, whRes, rxRes, stRes, facRes] = await Promise.all([
        api.dashboard(),
        api.drugs(),
        api.warehouses(),
        api.prescriptions(),
        api.stocktakingSessions(),
        api.factors(),
      ]);
      setSummary(dashRes);
      setPharmacyName(dashRes.pharmacyName);
      setOtcTechnicalFee(dashRes.otcTechnicalFeePerDrug);
      setDrugs(drugsRes.drugs);
      setWarehouses(whRes.warehouses);
      setPrescriptions(rxRes.prescriptions);
      setSessions(stRes.sessions);
      setFactors(facRes.factors);
      setDistributors(facRes.distributors);
    } catch (err) {
      if (err instanceof ApiError && err.isNetworkError) {
        showToast('ارتباط با سرور مرکزی برقرار نیست.', 'warning');
      } else if (err instanceof Error && !(err instanceof ApiError && err.status === 401)) {
        showToast(err.message, 'error');
      }
    } finally {
      setLoadingData(false);
    }
  }, [showToast]);

  const handleAuthenticated = useCallback(
    (data: { user: AuthUser; token: string; pharmacyName: string }) => {
      setAuthToken(data.token);
      setUser(data.user);
      setPharmacyName(data.pharmacyName);
      setNeedsSetup(false);
      setActiveScreen('dashboard');
      void refreshAll();
    },
    [refreshAll]
  );

  // Sync in-memory offline queue when back online
  const syncOfflineQueue = useCallback(async () => {
    if (offlineQueue.length === 0 || syncingQueue || !user) return;
    setSyncingQueue(true);
    const remaining: OfflineQueueItem[] = [];
    let syncedCount = 0;

    for (const item of offlineQueue) {
      try {
        await api.sendRaw(item.endpoint, item.method, item.payload);
        syncedCount += 1;
      } catch (err) {
        if (err instanceof ApiError && err.isNetworkError) {
          remaining.push(item);
        } else {
          showToast(`خطا در ارسال «${item.label}»`, 'error');
        }
      }
    }

    setOfflineQueue(remaining);
    setSyncingQueue(false);
    if (syncedCount > 0) {
      showToast(`${syncedCount} عملیات صف آفلاین با موفقیت ارسال شد.`);
      void refreshAll();
    }
  }, [offlineQueue, syncingQueue, user, showToast, refreshAll]);

  useEffect(() => {
    if (isOnline && offlineQueue.length > 0 && user) {
      void syncOfflineQueue();
    }
  }, [isOnline, offlineQueue.length, user, syncOfflineQueue]);

  // Barcode lookup with automatic Unknown Barcode Mapping modal trigger
  const handleLookupBarcode = useCallback(
    async (code: string): Promise<DrugItem | null> => {
      const cleaned = code.trim();
      if (!cleaned) return null;
      try {
        const res = await api.lookupBarcode(cleaned);
        if (res.found && res.drug) {
          return res.drug;
        }
        return await new Promise<DrugItem | null>((resolve) => {
          setUnknownBarcode(cleaned);
          setBarcodeResolveCallback(() => (mapped: DrugItem) => resolve(mapped));
        });
      } catch {
        // Fallback check against already loaded catalog in memory
        const localMatch = drugs.find(
          (d) =>
            d.barcodes.includes(cleaned) ||
            d.irc === cleaned ||
            d.virtualCode === cleaned
        );
        if (localMatch) return localMatch;
        setUnknownBarcode(cleaned);
        setBarcodeResolveCallback(null);
        return null;
      }
    },
    [drugs]
  );

  const handleBarcodeMapped = (mappedDrug: DrugItem) => {
    setDrugs((prev) => {
      const idx = prev.findIndex((d) => d.id === mappedDrug.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = mappedDrug;
        return next;
      }
      return [mappedDrug, ...prev];
    });
    setMappingRefreshKey((k) => k + 1);
    showToast(`بارکد به «${mappedDrug.nameFa}» متصل شد.`);
    if (barcodeResolveCallback) {
      barcodeResolveCallback(mappedDrug);
      setBarcodeResolveCallback(null);
    }
  };

  const handleSavePrescription = async (payload: {
    type: PrescriptionType;
    patientName: string;
    paymentMethod: PaymentMethod;
    discount: number;
    note: string;
    items: { drugId: string; quantity: number }[];
  }): Promise<{ queued: boolean; number?: string }> => {
    if (!isOnline) {
      setOfflineQueue((prev) => [
        ...prev,
        {
          id: `oq-${Date.now()}`,
          type: 'prescription',
          label: 'ثبت نسخه آزاد (OTC)',
          endpoint: '/api/prescriptions',
          method: 'POST',
          payload,
          createdAt: new Date().toISOString(),
        },
      ]);
      showToast('نسخه در صف آفلاین قرار گرفت و پس از اتصال ارسال می‌شود.', 'warning');
      return { queued: true };
    }
    try {
      const res = await api.createPrescription(payload);
      showToast(`نسخه ${res.prescription.number} با موفقیت ثبت شد.`);
      void refreshAll();
      return { queued: false, number: res.prescription.number };
    } catch (err) {
      if (err instanceof ApiError && err.isNetworkError) {
        setOfflineQueue((prev) => [
          ...prev,
          {
            id: `oq-${Date.now()}`,
            type: 'prescription',
            label: 'ثبت نسخه آزاد (OTC)',
            endpoint: '/api/prescriptions',
            method: 'POST',
            payload,
            createdAt: new Date().toISOString(),
          },
        ]);
        showToast('ارتباط قطع بود؛ نسخه در صف انتظار ارسال ثبت شد.', 'warning');
        return { queued: true };
      }
      throw err;
    }
  };

  const handleCreateStocktakingSession = async (payload: {
    title: string;
    warehouseId: string;
  }) => {
    const res = await api.createStocktakingSession(payload);
    setSessions((prev) => [res.session, ...prev]);
    showToast('جلسه انبارگردانی جدید ایجاد شد.');
    return res.session;
  };

  const handleSaveStocktakingCount = async (
    sessionId: string,
    drugId: string,
    countedQty: number
  ) => {
    if (!isOnline) {
      setOfflineQueue((prev) => [
        ...prev,
        {
          id: `oq-${Date.now()}`,
          type: 'stocktake_count',
          label: 'ثبت شمارش انبارگردانی',
          endpoint: `/api/stocktaking/sessions/${encodeURIComponent(sessionId)}/count`,
          method: 'POST',
          payload: { drugId, countedQty },
          createdAt: new Date().toISOString(),
        },
      ]);
      showToast('شمارش در صف آفلاین ذخیره شد.', 'warning');
      return;
    }
    try {
      const res = await api.saveStocktakingCount(sessionId, { drugId, countedQty });
      setSessions((prev) =>
        prev.map((s) => (s.id === res.session.id ? res.session : s))
      );
      showToast('شمارش و مغایرت با موفقیت ثبت شد.');
    } catch (err) {
      if (err instanceof ApiError && err.isNetworkError) {
        setOfflineQueue((prev) => [
          ...prev,
          {
            id: `oq-${Date.now()}`,
            type: 'stocktake_count',
            label: 'ثبت شمارش انبارگردانی',
            endpoint: `/api/stocktaking/sessions/${encodeURIComponent(sessionId)}/count`,
            method: 'POST',
            payload: { drugId, countedQty },
            createdAt: new Date().toISOString(),
          },
        ]);
        showToast('شمارش در صف آفلاین ذخیره شد.', 'warning');
        return;
      }
      showToast(err instanceof Error ? err.message : 'ثبت شمارش ناموفق بود.', 'error');
    }
  };

  const handleCreateFactor = async (payload: {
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
  }) => {
    const res = await api.createFactor(payload);
    setFactors((prev) => [res.factor, ...prev]);
    showToast(`فاکتور ${res.factor.factorNumber} ثبت و موجودی بروزرسانی شد.`);
    void refreshAll();
  };

  if (bootLoading) {
    return (
      <div className="min-h-dvh bg-[#F8FAFC] flex flex-col items-center justify-center gap-3 p-6">
        <img src="/icon.svg" alt="انباری فای" className="w-14 h-14 rounded-2xl shadow-md" />
        <p className="text-sm font-medium text-slate-600">در حال اتصال به انباری فای...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <LoginScreen
        pharmacyName={pharmacyName}
        needsSetup={needsSetup}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  return (
    <AppShell
      activeScreen={activeScreen}
      onNavigate={setActiveScreen}
      pharmacyName={pharmacyName}
      user={user}
      isOnline={isOnline}
      offlineQueueCount={offlineQueue.length}
      syncingQueue={syncingQueue}
      onSyncQueue={() => void syncOfflineQueue()}
    >
      {activeScreen === 'dashboard' && (
        <DashboardScreen
          summary={summary}
          loading={loadingData}
          isOnline={isOnline}
          offlineQueueCount={offlineQueue.length}
          onNavigate={setActiveScreen}
          onRefresh={() => void refreshAll()}
        />
      )}

      {activeScreen === 'new-prescription' && (
        <NewPrescriptionScreen
          drugs={drugs}
          otcTechnicalFeePerDrug={otcTechnicalFee}
          onLookupBarcode={handleLookupBarcode}
          onSavePrescription={handleSavePrescription}
          onSavedReturnHome={() => setActiveScreen('dashboard')}
        />
      )}

      {activeScreen === 'prescriptions' && (
        <PrescriptionsListScreen prescriptions={prescriptions} loading={loadingData} />
      )}

      {activeScreen === 'inventory' && (
        <InventoryScreen drugs={drugs} warehouses={warehouses} />
      )}

      {activeScreen === 'stocktaking' && (
        <StocktakingScreen
          sessions={sessions}
          drugs={drugs}
          warehouses={warehouses}
          onCreateSession={handleCreateStocktakingSession}
          onSaveCount={handleSaveStocktakingCount}
          onLookupBarcode={handleLookupBarcode}
        />
      )}

      {activeScreen === 'invoices' && (
        <InvoicesScreen
          factors={factors}
          distributors={distributors}
          drugs={drugs}
          onLookupBarcode={handleLookupBarcode}
          onCreateFactor={handleCreateFactor}
        />
      )}

      {activeScreen === 'reports' && <ReportsScreen />}

      {activeScreen === 'barcode-mapping' && (
        <BarcodeMappingScreen
          onLookupBarcode={handleLookupBarcode}
          refreshKey={mappingRefreshKey}
        />
      )}

      {activeScreen === 'settings' && (
        <SettingsScreen
          user={user}
          pharmacyName={pharmacyName}
          otcTechnicalFeePerDrug={otcTechnicalFee}
          onFeeUpdated={(fee) => {
            setOtcTechnicalFee(fee);
            void refreshAll();
          }}
          onNavigate={setActiveScreen}
          onLogout={handleLogout}
        />
      )}

      {/* Unknown Barcode Mapping Modal */}
      <BarcodeMappingModal
        open={Boolean(unknownBarcode)}
        barcode={unknownBarcode ?? ''}
        drugs={drugs}
        warehouses={warehouses}
        onClose={() => {
          setUnknownBarcode(null);
          setBarcodeResolveCallback(null);
        }}
        onMapped={handleBarcodeMapped}
      />

      {/* Non-intrusive Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed top-16 left-4 right-4 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 z-[90] px-4 py-3 rounded-2xl shadow-lg text-sm font-medium text-center animate-fade-fast ${
            toast.tone === 'error'
              ? 'bg-rose-600 text-white'
              : toast.tone === 'warning'
              ? 'bg-amber-600 text-white'
              : 'bg-slate-900 text-white'
          }`}
        >
          {toast.message}
        </div>
      )}
    </AppShell>
  );
}
