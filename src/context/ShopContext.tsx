import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { AppState } from 'react-native';
import { AppConfig } from '../config/appConfig';
import { shopRepository } from '../services/shopRepository';
import {
  ContactItem,
  EMPTY_SNAPSHOT,
  MainTab,
  ProductItem,
  RepoResult,
  ShopApp,
  ShopSnapshot,
  SyncButtonState,
  UserAccount,
} from '../types/models';

interface ShopContextValue {
  snapshot: ShopSnapshot;
  currentUser: UserAccount | null;
  localAvatarUri: string | null;
  selectedTab: MainTab;
  selectedAppId: string | null;
  searchQuery: string;
  isSyncing: boolean;
  syncButtonState: SyncButtonState;
  isAuthLoading: boolean;
  isProfileUpdating: boolean;
  appsScriptUrl: string;
  statusBanner: string | null;
  errorBanner: string | null;
  selectTab: (tab: MainTab) => void;
  openAppDetail: (appId: string) => void;
  closeAppDetail: () => void;
  setSearchQuery: (q: string) => void;
  clearMessages: () => void;
  refreshFromSheet: (fromUserTap: boolean) => Promise<void>;
  login: (username: string, password: string) => Promise<void>;
  register: (
    fullName: string,
    username: string,
    phone: string,
    email: string,
    password: string
  ) => Promise<void>;
  logout: () => Promise<void>;
  updateFullName: (newName: string) => Promise<void>;
  changePassword: (oldPassword: string, newPassword: string) => Promise<void>;
  uploadAvatar: (base64: string, previewUri: string) => Promise<void>;
  saveAppsScriptUrl: (url: string) => Promise<void>;
  saveShopTitle: (title: string) => Promise<void>;
  saveApp: (app: ShopApp) => Promise<void>;
  deleteApp: (appId: string) => Promise<void>;
  saveProduct: (product: ProductItem) => Promise<void>;
  deleteProduct: (productId: string) => Promise<void>;
  saveContact: (contact: ContactItem) => Promise<void>;
  deleteContact: (contactId: string) => Promise<void>;
}

const ShopContext = createContext<ShopContextValue | null>(null);

export function ShopProvider({ children }: { children: React.ReactNode }) {
  const [snapshot, setSnapshot] = useState<ShopSnapshot>(EMPTY_SNAPSHOT);
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [localAvatarUri, setLocalAvatarUri] = useState<string | null>(null);
  const [selectedTab, setSelectedTab] = useState<MainTab>('HOME');
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncButtonState, setSyncButtonState] = useState<SyncButtonState>('IDLE');
  const [isAuthLoading, setIsAuthLoading] = useState(false);
  const [isProfileUpdating, setIsProfileUpdating] = useState(false);
  const [appsScriptUrl, setAppsScriptUrl] = useState<string>(AppConfig.DEFAULT_APPS_SCRIPT_URL);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bannerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scheduleButtonReset = useCallback(() => {
    if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    resetTimerRef.current = setTimeout(() => {
      setSyncButtonState('IDLE');
    }, 2500);
  }, []);

  const showStatus = useCallback((msg: string) => {
    setErrorBanner(null);
    setStatusBanner(msg);
  }, []);

  const showError = useCallback((msg: string) => {
    setStatusBanner(null);
    setErrorBanner(msg);
  }, []);

  const clearMessages = useCallback(() => {
    setStatusBanner(null);
    setErrorBanner(null);
  }, []);

  useEffect(() => {
    if (!statusBanner && !errorBanner) return;
    if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    bannerTimerRef.current = setTimeout(() => {
      setStatusBanner(null);
      setErrorBanner(null);
    }, 3200);
    return () => {
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    };
  }, [statusBanner, errorBanner]);

  const applySnapshot = useCallback((next: ShopSnapshot) => {
    setSnapshot(next);
    setSelectedAppId((prev) => (prev && next.apps.some((a) => a.appId === prev) ? prev : null));
  }, []);

  const refreshFromSheet = useCallback(
    async (fromUserTap: boolean) => {
      if (fromUserTap) {
        if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
        if (!(await shopRepository.hasInternetConnection())) {
          setIsSyncing(false);
          setSyncButtonState('ERROR');
          scheduleButtonReset();
          return;
        }
        setIsSyncing(true);
        setSyncButtonState('SYNCING');
      } else {
        if (!(await shopRepository.hasInternetConnection())) return;
      }

      const res = await shopRepository.refreshFromSheet();
      if (res.ok) {
        applySnapshot(res.value);
        setIsSyncing(false);
        if (fromUserTap) {
          setSyncButtonState('SUCCESS');
          scheduleButtonReset();
        }
      } else {
        setIsSyncing(false);
        if (fromUserTap) {
          setSyncButtonState('ERROR');
          scheduleButtonReset();
        }
      }
    },
    [applySnapshot, scheduleButtonReset]
  );

  useEffect(() => {
    (async () => {
      const [initialSnap, savedUser, savedUrl] = await Promise.all([
        shopRepository.loadSnapshot(),
        shopRepository.loadSavedSession(),
        shopRepository.getAppsScriptUrl(),
      ]);
      setSnapshot(initialSnap);
      setCurrentUser(savedUser);
      setAppsScriptUrl(savedUser ? savedUrl : savedUrl);
      await refreshFromSheet(false);
    })();
  }, [refreshFromSheet]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        refreshFromSheet(false);
      }
    });
    const interval = setInterval(() => {
      if (AppState.currentState === 'active') {
        refreshFromSheet(false);
      }
    }, AppConfig.AUTO_SYNC_INTERVAL_MS);

    return () => {
      sub.remove();
      clearInterval(interval);
    };
  }, [refreshFromSheet]);

  const selectTab = useCallback(
    (tab: MainTab) => {
      setSelectedTab(tab);
      if (tab !== 'HOME') setSelectedAppId(null);
      setErrorBanner(null);
      if (tab === 'HOME' || tab === 'CONTACT') {
        refreshFromSheet(false);
      }
    },
    [refreshFromSheet]
  );

  const openAppDetail = useCallback(
    (appId: string) => {
      setSelectedAppId(appId);
      setSelectedTab('HOME');
      refreshFromSheet(false);
    },
    [refreshFromSheet]
  );

  const closeAppDetail = useCallback(() => {
    setSelectedAppId(null);
  }, []);

  const login = useCallback(
    async (username: string, password: string) => {
      setIsAuthLoading(true);
      clearMessages();
      const res = await shopRepository.login(username, password);
      setIsAuthLoading(false);
      if (res.ok) {
        setCurrentUser(res.value);
        setLocalAvatarUri(null);
        showStatus(
          res.value.role === 'admin'
            ? `Đã đăng nhập Admin: ${res.value.username}`
            : `Chào mừng ${res.value.fullName}`
        );
        await refreshFromSheet(false);
      } else {
        showError(res.error);
      }
    },
    [clearMessages, refreshFromSheet, showError, showStatus]
  );

  const register = useCallback(
    async (
      fullName: string,
      username: string,
      phone: string,
      email: string,
      password: string
    ) => {
      setIsAuthLoading(true);
      clearMessages();
      const res = await shopRepository.register(fullName, username, phone, email, password);
      setIsAuthLoading(false);
      if (res.ok) {
        setCurrentUser(res.value);
        setLocalAvatarUri(null);
        setSelectedTab('LOGIN');
        showStatus('Đăng ký thành công! Tài khoản đã được lưu lên Google Sheet.');
        await refreshFromSheet(false);
      } else {
        showError(res.error);
      }
    },
    [clearMessages, refreshFromSheet, showError, showStatus]
  );

  const logout = useCallback(async () => {
    await shopRepository.logout();
    setCurrentUser(null);
    setLocalAvatarUri(null);
    showStatus('Đã đăng xuất tài khoản');
  }, [showStatus]);

  const updateFullName = useCallback(
    async (newName: string) => {
      setIsProfileUpdating(true);
      clearMessages();
      const res = await shopRepository.updateFullName(newName);
      setIsProfileUpdating(false);
      if (res.ok) {
        setCurrentUser(res.value);
        showStatus('Đã cập nhật tên lên Google Sheet');
      } else {
        showError(res.error);
      }
    },
    [clearMessages, showError, showStatus]
  );

  const changePassword = useCallback(
    async (oldPassword: string, newPassword: string) => {
      setIsProfileUpdating(true);
      clearMessages();
      const res = await shopRepository.changePassword(oldPassword, newPassword);
      setIsProfileUpdating(false);
      if (res.ok) {
        setCurrentUser(res.value);
        showStatus('Đã đổi mật khẩu & cập nhật Google Sheet');
      } else {
        showError(res.error);
      }
    },
    [clearMessages, showError, showStatus]
  );

  const uploadAvatar = useCallback(
    async (base64: string, previewUri: string) => {
      setIsProfileUpdating(true);
      clearMessages();
      const res = await shopRepository.uploadAvatar(base64);
      setIsProfileUpdating(false);
      if (res.ok) {
        setCurrentUser(res.value);
        setLocalAvatarUri(previewUri);
        showStatus('Đã tải ảnh đại diện lên Google Drive');
      } else {
        showError(res.error);
      }
    },
    [clearMessages, showError, showStatus]
  );

  const saveAppsScriptUrl = useCallback(
    async (url: string) => {
      await shopRepository.setAppsScriptUrl(url);
      setAppsScriptUrl(url.trim() || AppConfig.DEFAULT_APPS_SCRIPT_URL);
      await refreshFromSheet(true);
    },
    [refreshFromSheet]
  );

  const runAdminMutation = useCallback(
    async (msg: string, fn: () => Promise<RepoResult<ShopSnapshot>>) => {
      setIsSyncing(true);
      clearMessages();
      const res = await fn();
      setIsSyncing(false);
      if (res.ok) {
        applySnapshot(res.value);
        showStatus(msg);
      } else {
        showError(res.error);
      }
    },
    [applySnapshot, clearMessages, showError, showStatus]
  );

  const saveShopTitle = useCallback(
    (title: string) =>
      runAdminMutation('Đã cập nhật tiêu đề trang chủ lên Google Sheet', () =>
        shopRepository.saveShopTitle(title)
      ),
    [runAdminMutation]
  );

  const saveApp = useCallback(
    (app: ShopApp) =>
      runAdminMutation('Đã lưu ứng dụng & cập nhật Google Sheet', () =>
        shopRepository.saveApp(app)
      ),
    [runAdminMutation]
  );

  const deleteApp = useCallback(
    (appId: string) =>
      runAdminMutation('Đã xóa ứng dụng & cập nhật Google Sheet', () =>
        shopRepository.deleteApp(appId)
      ),
    [runAdminMutation]
  );

  const saveProduct = useCallback(
    (product: ProductItem) =>
      runAdminMutation('Đã cập nhật sản phẩm lên Google Sheet', () =>
        shopRepository.saveProduct(product)
      ),
    [runAdminMutation]
  );

  const deleteProduct = useCallback(
    (productId: string) =>
      runAdminMutation('Đã xóa sản phẩm khỏi Google Sheet', () =>
        shopRepository.deleteProduct(productId)
      ),
    [runAdminMutation]
  );

  const saveContact = useCallback(
    (contact: ContactItem) =>
      runAdminMutation('Đã lưu thông tin liên hệ lên Google Sheet', () =>
        shopRepository.saveContact(contact)
      ),
    [runAdminMutation]
  );

  const deleteContact = useCallback(
    (contactId: string) =>
      runAdminMutation('Đã xóa thông tin liên hệ', () =>
        shopRepository.deleteContact(contactId)
      ),
    [runAdminMutation]
  );

  return (
    <ShopContext.Provider
      value={{
        snapshot,
        currentUser,
        localAvatarUri,
        selectedTab,
        selectedAppId,
        searchQuery,
        isSyncing,
        syncButtonState,
        isAuthLoading,
        isProfileUpdating,
        appsScriptUrl,
        statusBanner,
        errorBanner,
        selectTab,
        openAppDetail,
        closeAppDetail,
        setSearchQuery,
        clearMessages,
        refreshFromSheet,
        login,
        register,
        logout,
        updateFullName,
        changePassword,
        uploadAvatar,
        saveAppsScriptUrl,
        saveShopTitle,
        saveApp,
        deleteApp,
        saveProduct,
        deleteProduct,
        saveContact,
        deleteContact,
      }}
    >
      {children}
    </ShopContext.Provider>
  );
}

export function useShop(): ShopContextValue {
  const ctx = useContext(ShopContext);
  if (!ctx) throw new Error('useShop must be used inside ShopProvider');
  return ctx;
}
