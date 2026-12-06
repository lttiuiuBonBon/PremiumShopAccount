import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Network from 'expo-network';
import { AppConfig } from '../config/appConfig';
import {
  ContactItem,
  EMPTY_SNAPSHOT,
  ProductItem,
  RepoResult,
  ShopApp,
  ShopSnapshot,
  UserAccount,
} from '../types/models';
import { googleSheetApi } from './googleSheetApi';

const KEY_SCRIPT_URL = 'apps_script_url';
const KEY_SNAPSHOT = 'shop_snapshot_json';
const KEY_USER = 'current_user_json';
const KEY_SESSION_PW = 'user_session_pw';

let cachedSessionPassword = '';

export async function getAppsScriptUrl(): Promise<string> {
  const saved = (await AsyncStorage.getItem(KEY_SCRIPT_URL))?.trim() || '';
  return saved || AppConfig.DEFAULT_APPS_SCRIPT_URL;
}

export async function setAppsScriptUrl(url: string): Promise<void> {
  await AsyncStorage.setItem(KEY_SCRIPT_URL, url.trim());
}

export async function hasInternetConnection(): Promise<boolean> {
  try {
    const state = await Network.getNetworkStateAsync();
    return state.isConnected !== false;
  } catch {
    return true;
  }
}

export async function loadSnapshot(): Promise<ShopSnapshot> {
  try {
    const raw = await AsyncStorage.getItem(KEY_SNAPSHOT);
    if (!raw) return EMPTY_SNAPSHOT;
    const parsed = JSON.parse(raw) as ShopSnapshot;
    return parsed || EMPTY_SNAPSHOT;
  } catch {
    return EMPTY_SNAPSHOT;
  }
}

async function saveSnapshot(snapshot: ShopSnapshot): Promise<void> {
  await AsyncStorage.setItem(KEY_SNAPSHOT, JSON.stringify(snapshot));
}

export async function loadSavedSession(): Promise<UserAccount | null> {
  try {
    const raw = await AsyncStorage.getItem(KEY_USER);
    if (!raw) return null;
    cachedSessionPassword = (await AsyncStorage.getItem(KEY_SESSION_PW)) || '';
    return JSON.parse(raw) as UserAccount;
  } catch {
    return null;
  }
}

async function saveSession(user: UserAccount | null, rawPassword?: string): Promise<void> {
  if (!user) {
    cachedSessionPassword = '';
    await AsyncStorage.multiRemove([KEY_USER, KEY_SESSION_PW]);
    return;
  }
  await AsyncStorage.setItem(KEY_USER, JSON.stringify(user));
  if (rawPassword) {
    cachedSessionPassword = rawPassword;
    await AsyncStorage.setItem(KEY_SESSION_PW, rawPassword);
  }
}

export const shopRepository = {
  getAppsScriptUrl,
  setAppsScriptUrl,
  hasInternetConnection,
  loadSnapshot,
  loadSavedSession,

  async logout(): Promise<void> {
    await saveSession(null);
  },

  async refreshFromSheet(): Promise<RepoResult<ShopSnapshot>> {
    if (!(await hasInternetConnection())) {
      return { ok: false, error: 'Không thể đồng bộ dữ liệu vì không có Internet' };
    }
    const url = await getAppsScriptUrl();
    if (!url.startsWith('https://')) {
      return { ok: false, error: 'Chưa liên kết Google Sheet' };
    }
    const res = await googleSheetApi.fetchShopData(url);
    if (res.ok) {
      await saveSnapshot(res.value);
    }
    return res;
  },

  async login(username: string, password: string): Promise<RepoResult<UserAccount>> {
    if (!(await hasInternetConnection())) {
      return { ok: false, error: 'Không thể đăng nhập vì không có Internet' };
    }
    const cleanUser = username.trim();
    if (!cleanUser || !password) {
      return { ok: false, error: 'Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu' };
    }
    const url = await getAppsScriptUrl();
    const res = await googleSheetApi.login(url, cleanUser, password);
    if (res.ok) {
      await saveSession(res.value, password);
    }
    return res;
  },

  async register(
    fullName: string,
    username: string,
    phone: string,
    email: string,
    password: string
  ): Promise<RepoResult<UserAccount>> {
    if (!(await hasInternetConnection())) {
      return { ok: false, error: 'Không thể đăng ký vì không có Internet' };
    }
    const cleanName = fullName.trim();
    const cleanUser = username.trim();
    if (!cleanName || !cleanUser) {
      return { ok: false, error: 'Vui lòng nhập đầy đủ họ tên và tên đăng nhập' };
    }
    if (password.length < AppConfig.MIN_PASSWORD_LENGTH) {
      return {
        ok: false,
        error: `Mật khẩu cần tối thiểu ${AppConfig.MIN_PASSWORD_LENGTH} ký tự`,
      };
    }
    const url = await getAppsScriptUrl();
    const res = await googleSheetApi.register(
      url,
      cleanName,
      cleanUser,
      phone.trim(),
      email.trim(),
      password
    );
    if (res.ok) {
      await saveSession(res.value, password);
    }
    return res;
  },

  async updateFullName(newName: string): Promise<RepoResult<UserAccount>> {
    if (!(await hasInternetConnection())) {
      return { ok: false, error: 'Không thể cập nhật vì không có Internet' };
    }
    const user = await loadSavedSession();
    if (!user) return { ok: false, error: 'Bạn chưa đăng nhập' };
    const cleanName = newName.trim();
    if (!cleanName) return { ok: false, error: 'Tên hiển thị không được để trống' };
    if (!cachedSessionPassword) {
      return { ok: false, error: 'Phiên đăng nhập cũ, vui lòng đăng nhập lại' };
    }
    const url = await getAppsScriptUrl();
    const res = await googleSheetApi.updateProfile(
      url,
      user.username,
      cachedSessionPassword,
      cleanName
    );
    if (res.ok) {
      await saveSession(res.value);
    }
    return res;
  },

  async changePassword(oldPassword: string, newPassword: string): Promise<RepoResult<UserAccount>> {
    if (!(await hasInternetConnection())) {
      return { ok: false, error: 'Không thể đổi mật khẩu vì không có Internet' };
    }
    const user = await loadSavedSession();
    if (!user) return { ok: false, error: 'Bạn chưa đăng nhập' };
    if (!oldPassword) return { ok: false, error: 'Vui lòng nhập mật khẩu hiện tại' };
    if (newPassword.length < AppConfig.MIN_PASSWORD_LENGTH) {
      return {
        ok: false,
        error: `Mật khẩu mới cần tối thiểu ${AppConfig.MIN_PASSWORD_LENGTH} ký tự`,
      };
    }
    const url = await getAppsScriptUrl();
    const res = await googleSheetApi.changePassword(
      url,
      user.username,
      oldPassword,
      newPassword
    );
    if (res.ok) {
      await saveSession(res.value, newPassword);
    }
    return res;
  },

  async uploadAvatar(base64Data: string): Promise<RepoResult<UserAccount>> {
    if (!(await hasInternetConnection())) {
      return { ok: false, error: 'Không thể tải ảnh đại diện vì không có Internet' };
    }
    const user = await loadSavedSession();
    if (!user) return { ok: false, error: 'Bạn chưa đăng nhập' };
    if (!cachedSessionPassword) {
      return { ok: false, error: 'Phiên đăng nhập cũ, vui lòng đăng nhập lại' };
    }
    const fileName = `avatar_${user.username}_${Date.now()}.jpg`;
    const url = await getAppsScriptUrl();
    const res = await googleSheetApi.uploadAvatar(
      url,
      user.username,
      cachedSessionPassword,
      fileName,
      'image/jpeg',
      base64Data
    );
    if (res.ok) {
      await saveSession(res.value);
    }
    return res;
  },

  async saveShopTitle(title: string): Promise<RepoResult<ShopSnapshot>> {
    return runAdminOp((url, admin) =>
      googleSheetApi.saveShopTitle(url, admin.username, cachedSessionPassword, title.trim())
    );
  },

  async saveApp(app: ShopApp): Promise<RepoResult<ShopSnapshot>> {
    const normalized: ShopApp = {
      ...app,
      appId:
        app.appId.trim() ||
        app.appName
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '') ||
        `app-${Date.now()}`,
    };
    return runAdminOp((url, admin) =>
      googleSheetApi.saveApp(url, admin.username, cachedSessionPassword, normalized)
    );
  },

  async deleteApp(appId: string): Promise<RepoResult<ShopSnapshot>> {
    return runAdminOp((url, admin) =>
      googleSheetApi.deleteApp(url, admin.username, cachedSessionPassword, appId)
    );
  },

  async saveProduct(product: ProductItem): Promise<RepoResult<ShopSnapshot>> {
    const normalized: ProductItem = {
      ...product,
      productId: product.productId.trim() || `prd-${Date.now()}`,
    };
    return runAdminOp((url, admin) =>
      googleSheetApi.saveProduct(url, admin.username, cachedSessionPassword, normalized)
    );
  },

  async deleteProduct(productId: string): Promise<RepoResult<ShopSnapshot>> {
    return runAdminOp((url, admin) =>
      googleSheetApi.deleteProduct(url, admin.username, cachedSessionPassword, productId)
    );
  },

  async saveContact(contact: ContactItem): Promise<RepoResult<ShopSnapshot>> {
    const normalized: ContactItem = {
      ...contact,
      contactId: contact.contactId.trim() || `cnt-${Date.now()}`,
    };
    return runAdminOp((url, admin) =>
      googleSheetApi.saveContact(url, admin.username, cachedSessionPassword, normalized)
    );
  },

  async deleteContact(contactId: string): Promise<RepoResult<ShopSnapshot>> {
    return runAdminOp((url, admin) =>
      googleSheetApi.deleteContact(url, admin.username, cachedSessionPassword, contactId)
    );
  },
};

async function runAdminOp(
  fn: (url: string, admin: UserAccount) => Promise<RepoResult<ShopSnapshot>>
): Promise<RepoResult<ShopSnapshot>> {
  if (!(await hasInternetConnection())) {
    return { ok: false, error: 'Không thể đồng bộ dữ liệu vì không có Internet' };
  }
  const user = await loadSavedSession();
  if (!user || user.role !== 'admin') {
    return { ok: false, error: 'Chỉ tài khoản Admin mới có quyền chỉnh sửa' };
  }
  const url = await getAppsScriptUrl();
  if (!url.startsWith('https://')) {
    return { ok: false, error: 'Chưa liên kết Google Sheet' };
  }
  const res = await fn(url, user);
  if (res.ok) {
    await saveSnapshot(res.value);
  }
  return res;
}
