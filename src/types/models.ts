export type UserRole = 'admin' | 'customer';

export type MainTab = 'HOME' | 'CONTACT' | 'LOGIN' | 'REGISTER';

export type SyncButtonState = 'IDLE' | 'SYNCING' | 'SUCCESS' | 'ERROR';

export interface ShopApp {
  appId: string;
  appName: string;
  subtitle: string;
  description: string;
  accentColor: string;
  iconKey: string;
  sortOrder: number;
}

export interface ProductItem {
  productId: string;
  appId: string;
  name: string;
  duration: string;
  warranty: string;
  price: string;
  note: string;
  updatedAt: string;
}

export interface ContactItem {
  contactId: string;
  label: string;
  value: string;
  actionUrl: string;
  iconType: string;
  sortOrder: number;
}

export interface UserAccount {
  userId: string;
  username: string;
  fullName: string;
  phone: string;
  email: string;
  role: UserRole;
  createdAt: string;
  avatarUrl: string;
}

export interface ShopSnapshot {
  shopTitle: string;
  apps: ShopApp[];
  products: ProductItem[];
  contacts: ContactItem[];
  syncedAt: string;
}

export type RepoResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: string };

export const EMPTY_SNAPSHOT: ShopSnapshot = {
  shopTitle: 'Premium Account Store',
  apps: [],
  products: [],
  contacts: [],
  syncedAt: '',
};
