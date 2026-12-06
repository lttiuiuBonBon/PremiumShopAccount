import { AppConfig } from '../config/appConfig';
import {
  ContactItem,
  ProductItem,
  RepoResult,
  ShopApp,
  ShopSnapshot,
  UserAccount,
} from '../types/models';

const REQUEST_TIMEOUT_MS = 22000;

interface RawApiResponse {
  ok?: boolean;
  message?: string;
  error?: string;
  data?: {
    shopTitle?: string;
    apps?: Partial<ShopApp>[];
    products?: Partial<ProductItem>[];
    contacts?: Partial<ContactItem>[];
    syncedAt?: string;
  };
  user?: Partial<UserAccount>;
}

function normalizeSnapshot(raw?: RawApiResponse['data']): ShopSnapshot {
  return {
    shopTitle: raw?.shopTitle?.trim() || 'Premium Account Store',
    apps: (raw?.apps ?? []).map((a, idx) => ({
      appId: a.appId ?? `app-${idx}`,
      appName: a.appName ?? '',
      subtitle: a.subtitle ?? '',
      description: a.description ?? '',
      accentColor: a.accentColor || '#38BDF8',
      iconKey: a.iconKey || 'default',
      sortOrder: typeof a.sortOrder === 'number' ? a.sortOrder : 99,
    })),
    products: (raw?.products ?? []).map((p, idx) => ({
      productId: p.productId ?? `prd-${idx}`,
      appId: p.appId ?? '',
      name: p.name ?? '',
      duration: p.duration ?? '',
      warranty: p.warranty ?? '',
      price: p.price ?? '',
      note: p.note ?? '',
      updatedAt: p.updatedAt ?? '',
    })),
    contacts: (raw?.contacts ?? []).map((c, idx) => ({
      contactId: c.contactId ?? `cnt-${idx}`,
      label: c.label ?? '',
      value: c.value ?? '',
      actionUrl: c.actionUrl ?? '',
      iconType: c.iconType || 'phone',
      sortOrder: typeof c.sortOrder === 'number' ? c.sortOrder : 99,
    })),
    syncedAt: raw?.syncedAt ?? '',
  };
}

function normalizeUser(raw?: RawApiResponse['user']): UserAccount | null {
  if (!raw?.username) return null;
  return {
    userId: raw.userId ?? '',
    username: raw.username,
    fullName: raw.fullName ?? '',
    phone: raw.phone ?? '',
    email: raw.email ?? '',
    role: raw.role?.toLowerCase() === 'admin' ? 'admin' : 'customer',
    createdAt: raw.createdAt ?? '',
    avatarUrl: raw.avatarUrl ?? '',
  };
}

async function fetchWithTimeout(url: string, init?: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function parseJsonResponse<T>(
  response: Response,
  mapper: (dto: RawApiResponse) => T
): Promise<RepoResult<T>> {
  const text = await response.text();
  if (!response.ok) {
    return { ok: false, error: `HTTP ${response.status}: Không thể kết nối Google Sheet` };
  }
  if (text.trimStart().startsWith('<')) {
    return { ok: false, error: "Apps Script trả về HTML. Kiểm tra quyền deploy 'Anyone'." };
  }
  const dto = JSON.parse(text) as RawApiResponse;
  if (!dto.ok) {
    return { ok: false, error: dto.error || 'Thao tác thất bại trên Google Sheet' };
  }
  return { ok: true, value: mapper(dto) };
}

function mapNetworkError(err: unknown): string {
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  if (
    msg.includes('network') ||
    msg.includes('failed to fetch') ||
    msg.includes('abort') ||
    msg.includes('timeout') ||
    msg.includes('internet') ||
    msg.includes('offline')
  ) {
    return 'Không thể đồng bộ dữ liệu vì không có Internet';
  }
  return err instanceof Error ? err.message : 'Lỗi kết nối Google Sheet';
}

async function executeGet<T>(
  scriptUrl: string,
  action: string,
  mapper: (dto: RawApiResponse) => T
): Promise<RepoResult<T>> {
  try {
    const sep = scriptUrl.includes('?') ? '&' : '?';
    const url = `${scriptUrl}${sep}action=${encodeURIComponent(action)}&_t=${Date.now()}`;
    const res = await fetchWithTimeout(url, { method: 'GET' });
    return await parseJsonResponse(res, mapper);
  } catch (err) {
    return { ok: false, error: mapNetworkError(err) };
  }
}

async function executePost<T>(
  scriptUrl: string,
  payload: Record<string, unknown>,
  mapper: (dto: RawApiResponse) => T
): Promise<RepoResult<T>> {
  try {
    const res = await fetchWithTimeout(scriptUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      body: JSON.stringify({ ...payload, secret: AppConfig.APP_SECRET }),
    });
    return await parseJsonResponse(res, mapper);
  } catch (err) {
    return { ok: false, error: mapNetworkError(err) };
  }
}

export const googleSheetApi = {
  fetchShopData(scriptUrl: string): Promise<RepoResult<ShopSnapshot>> {
    return executeGet(scriptUrl, 'getShopData', (dto) => normalizeSnapshot(dto.data));
  },

  login(scriptUrl: string, username: string, password: string): Promise<RepoResult<UserAccount>> {
    return executePost(scriptUrl, { action: 'login', username, password }, (dto) => {
      const user = normalizeUser(dto.user);
      if (!user) throw new Error('Phản hồi thiếu thông tin tài khoản');
      return user;
    });
  },

  register(
    scriptUrl: string,
    fullName: string,
    username: string,
    phone: string,
    email: string,
    password: string
  ): Promise<RepoResult<UserAccount>> {
    return executePost(
      scriptUrl,
      { action: 'register', fullName, username, phone, email, password },
      (dto) => {
        const user = normalizeUser(dto.user);
        if (!user) throw new Error('Không thể tạo tài khoản');
        return user;
      }
    );
  },

  updateProfile(
    scriptUrl: string,
    username: string,
    password: string,
    fullName: string
  ): Promise<RepoResult<UserAccount>> {
    return executePost(
      scriptUrl,
      { action: 'updateProfile', username, password, fullName },
      (dto) => {
        const user = normalizeUser(dto.user);
        if (!user) throw new Error('Không thể cập nhật tên');
        return user;
      }
    );
  },

  changePassword(
    scriptUrl: string,
    username: string,
    oldPassword: string,
    newPassword: string
  ): Promise<RepoResult<UserAccount>> {
    return executePost(
      scriptUrl,
      { action: 'changePassword', username, oldPassword, newPassword },
      (dto) => {
        const user = normalizeUser(dto.user);
        if (!user) throw new Error('Không thể đổi mật khẩu');
        return user;
      }
    );
  },

  uploadAvatar(
    scriptUrl: string,
    username: string,
    password: string,
    fileName: string,
    mimeType: string,
    base64Data: string
  ): Promise<RepoResult<UserAccount>> {
    return executePost(
      scriptUrl,
      { action: 'uploadAvatar', username, password, fileName, mimeType, base64Data },
      (dto) => {
        const user = normalizeUser(dto.user);
        if (!user) throw new Error('Không thể cập nhật ảnh đại diện');
        return user;
      }
    );
  },

  saveShopTitle(
    scriptUrl: string,
    adminUsername: string,
    adminPassword: string,
    shopTitle: string
  ): Promise<RepoResult<ShopSnapshot>> {
    return executePost(
      scriptUrl,
      { action: 'saveShopTitle', adminUsername, adminPassword, shopTitle },
      (dto) => normalizeSnapshot(dto.data)
    );
  },

  saveApp(
    scriptUrl: string,
    adminUsername: string,
    adminPassword: string,
    app: ShopApp
  ): Promise<RepoResult<ShopSnapshot>> {
    return executePost(
      scriptUrl,
      { action: 'saveApp', adminUsername, adminPassword, payload: app },
      (dto) => normalizeSnapshot(dto.data)
    );
  },

  deleteApp(
    scriptUrl: string,
    adminUsername: string,
    adminPassword: string,
    appId: string
  ): Promise<RepoResult<ShopSnapshot>> {
    return executePost(
      scriptUrl,
      { action: 'deleteApp', adminUsername, adminPassword, appId },
      (dto) => normalizeSnapshot(dto.data)
    );
  },

  saveProduct(
    scriptUrl: string,
    adminUsername: string,
    adminPassword: string,
    product: ProductItem
  ): Promise<RepoResult<ShopSnapshot>> {
    return executePost(
      scriptUrl,
      { action: 'saveProduct', adminUsername, adminPassword, payload: product },
      (dto) => normalizeSnapshot(dto.data)
    );
  },

  deleteProduct(
    scriptUrl: string,
    adminUsername: string,
    adminPassword: string,
    productId: string
  ): Promise<RepoResult<ShopSnapshot>> {
    return executePost(
      scriptUrl,
      { action: 'deleteProduct', adminUsername, adminPassword, productId },
      (dto) => normalizeSnapshot(dto.data)
    );
  },

  saveContact(
    scriptUrl: string,
    adminUsername: string,
    adminPassword: string,
    contact: ContactItem
  ): Promise<RepoResult<ShopSnapshot>> {
    return executePost(
      scriptUrl,
      { action: 'saveContact', adminUsername, adminPassword, payload: contact },
      (dto) => normalizeSnapshot(dto.data)
    );
  },

  deleteContact(
    scriptUrl: string,
    adminUsername: string,
    adminPassword: string,
    contactId: string
  ): Promise<RepoResult<ShopSnapshot>> {
    return executePost(
      scriptUrl,
      { action: 'deleteContact', adminUsername, adminPassword, contactId },
      (dto) => normalizeSnapshot(dto.data)
    );
  },
};
