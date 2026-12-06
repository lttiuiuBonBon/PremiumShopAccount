import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppEditorModal, ShopTitleModal } from '../components/AdminModals';
import {
  GlassPalette,
  hexWithAlpha,
  LiquidGlassCard,
  SyncStatusButton,
} from '../components/LiquidGlass';
import { useShop } from '../context/ShopContext';
import { ShopApp } from '../types/models';

export function iconForAppKey(key: string): keyof typeof Ionicons.glyphMap {
  switch (key.toLowerCase()) {
    case 'tiktok':
      return 'musical-notes';
    case 'youtube':
      return 'logo-youtube';
    case 'netflix':
      return 'film';
    case 'spotify':
      return 'play-circle';
    case 'ai':
    case 'chatgpt':
      return 'sparkles';
    case 'design':
    case 'canva':
      return 'color-palette';
    case 'video':
    case 'capcut':
      return 'videocam';
    default:
      return 'globe';
  }
}

export function HomeScreen() {
  const insets = useSafeAreaInsets();
  const {
    snapshot,
    currentUser,
    searchQuery,
    setSearchQuery,
    syncButtonState,
    refreshFromSheet,
    openAppDetail,
    saveShopTitle,
    saveApp,
    deleteApp,
  } = useShop();

  const isAdmin = currentUser?.role === 'admin';
  const query = searchQuery.trim();
  const [editingApp, setEditingApp] = useState<ShopApp | null>(null);
  const [showAddApp, setShowAddApp] = useState(false);
  const [showEditTitle, setShowEditTitle] = useState(false);

  const filteredApps = useMemo(() => {
    if (!query) return snapshot.apps;
    const q = query.toLowerCase();
    const productMatchedIds = new Set(
      snapshot.products
        .filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.price.toLowerCase().includes(q) ||
            p.duration.toLowerCase().includes(q)
        )
        .map((p) => p.appId)
    );
    return snapshot.apps.filter(
      (a) =>
        a.appName.toLowerCase().includes(q) ||
        a.subtitle.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q) ||
        productMatchedIds.has(a.appId)
    );
  }, [query, snapshot.apps, snapshot.products]);

  const matchingProducts = useMemo(() => {
    if (!query) return [];
    const q = query.toLowerCase();
    return snapshot.products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.duration.toLowerCase().includes(q) ||
        p.warranty.toLowerCase().includes(q) ||
        p.price.toLowerCase().includes(q)
    );
  }, [query, snapshot.products]);

  const rows = useMemo(() => {
    const out: ShopApp[][] = [];
    for (let i = 0; i < filteredApps.length; i += 2) {
      out.push(filteredApps.slice(i, i + 2));
    }
    return out;
  }, [filteredApps]);

  return (
    <View style={styles.flex}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: insets.top + 14, paddingBottom: insets.bottom + 114 },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerRow}>
          <View style={styles.titleWrap}>
            <Text numberOfLines={1} style={styles.titleText}>
              {snapshot.shopTitle}
            </Text>
            {isAdmin && (
              <Pressable onPress={() => setShowEditTitle(true)} style={styles.editIconBtn}>
                <Ionicons name="pencil" size={16} color={GlassPalette.AuroraCyan} />
              </Pressable>
            )}
          </View>

          <View style={styles.headerActions}>
            {isAdmin && (
              <Pressable onPress={() => setShowAddApp(true)} style={styles.addAppBtn}>
                <Ionicons name="add" size={16} color="#FFFFFF" />
                <Text style={styles.addAppText}>Thêm App</Text>
              </Pressable>
            )}
            <SyncStatusButton
              status={syncButtonState}
              onPress={() => refreshFromSheet(true)}
            />
          </View>
        </View>

        <LiquidGlassCard cornerRadius={20}>
          <View style={styles.searchBar}>
            <Ionicons name="search" size={19} color={GlassPalette.AuroraCyan} />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Tìm ứng dụng hoặc gói tài khoản (TikTok, YouTube...)"
              placeholderTextColor={GlassPalette.TextMuted}
              style={styles.searchInput}
            />
            {searchQuery.length > 0 && (
              <Pressable onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={19} color={GlassPalette.TextSecondary} />
              </Pressable>
            )}
          </View>
        </LiquidGlassCard>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            {query
              ? `Ứng dụng phù hợp (${filteredApps.length})`
              : `Ứng dụng đang bán (${filteredApps.length})`}
          </Text>
          {currentUser && (
            <Text
              style={[
                styles.roleTag,
                { color: isAdmin ? GlassPalette.PriceGold : GlassPalette.AuroraCyan },
              ]}
            >
              {isAdmin ? 'Quyền Admin' : `Khách: ${currentUser.username}`}
            </Text>
          )}
        </View>

        {filteredApps.length === 0 ? (
          <LiquidGlassCard>
            <View style={styles.emptyBox}>
              <Text style={styles.emptyTitle}>
                {query
                  ? `Không tìm thấy kết quả cho "${query}"`
                  : 'Chưa có dữ liệu sản phẩm trong Google Sheet'}
              </Text>
              <Text style={styles.emptySub}>
                {query
                  ? 'Hãy thử tìm từ khóa khác.'
                  : 'Thêm ứng dụng vào file Google Sheet hoặc nhấn nút Đồng bộ ở góc trên để tải dữ liệu.'}
              </Text>
            </View>
          </LiquidGlassCard>
        ) : (
          rows.map((pair, idx) => (
            <View key={idx} style={styles.gridRow}>
              {pair.map((app) => {
                const appProducts = snapshot.products.filter((p) => p.appId === app.appId);
                const accent = app.accentColor || GlassPalette.AuroraCyan;
                const firstPrice = appProducts[0]?.price;

                return (
                  <View key={app.appId} style={styles.gridCol}>
                    <LiquidGlassCard
                      cornerRadius={22}
                      tintColor={accent}
                      onPress={() => openAppDetail(app.appId)}
                    >
                      <View style={styles.tileBody}>
                        <View style={styles.tileTop}>
                          <View
                            style={[
                              styles.appIconBox,
                              { backgroundColor: hexWithAlpha(accent, 0.55) },
                            ]}
                          >
                            <Ionicons
                              name={iconForAppKey(app.iconKey)}
                              size={23}
                              color="#FFFFFF"
                            />
                          </View>

                          {isAdmin ? (
                            <View style={styles.adminMiniRow}>
                              <Pressable
                                onPress={() => setEditingApp(app)}
                                style={styles.miniBtn}
                              >
                                <Ionicons
                                  name="pencil"
                                  size={15}
                                  color={GlassPalette.TextSecondary}
                                />
                              </Pressable>
                              <Pressable
                                onPress={() => deleteApp(app.appId)}
                                style={styles.miniBtn}
                              >
                                <Ionicons
                                  name="trash-outline"
                                  size={15}
                                  color={GlassPalette.DangerRed}
                                />
                              </Pressable>
                            </View>
                          ) : (
                            <View style={styles.countPill}>
                              <Text style={styles.countPillText}>{appProducts.length} gói</Text>
                            </View>
                          )}
                        </View>

                        <Text numberOfLines={1} style={styles.appName}>
                          {app.appName}
                        </Text>
                        <Text numberOfLines={1} style={styles.appSubtitle}>
                          {app.subtitle || 'Tài khoản Premium'}
                        </Text>
                        <Text style={styles.priceHint}>
                          {firstPrice ? `Từ ${firstPrice}` : 'Xem chi tiết'}
                        </Text>
                      </View>
                    </LiquidGlassCard>
                  </View>
                );
              })}
              {pair.length === 1 && <View style={styles.gridCol} />}
            </View>
          ))
        )}

        {query.length > 0 && matchingProducts.length > 0 && (
          <View style={styles.matchSection}>
            <Text style={styles.sectionTitle}>
              Gói sản phẩm khớp từ khóa ({matchingProducts.length})
            </Text>
            {matchingProducts.map((product) => {
              const parent = snapshot.apps.find((a) => a.appId === product.appId);
              return (
                <LiquidGlassCard
                  key={product.productId}
                  cornerRadius={18}
                  onPress={() => openAppDetail(product.appId)}
                >
                  <View style={styles.matchRow}>
                    <View style={styles.flex}>
                      <Text style={styles.matchTitle}>{product.name}</Text>
                      <Text style={styles.matchMeta}>
                        {parent?.appName || product.appId} • HSD: {product.duration} • BH:{' '}
                        {product.warranty}
                      </Text>
                    </View>
                    <Text style={styles.matchPrice}>{product.price}</Text>
                  </View>
                </LiquidGlassCard>
              );
            })}
          </View>
        )}
      </ScrollView>

      <AppEditorModal
        visible={showAddApp || editingApp !== null}
        initial={editingApp}
        onClose={() => {
          setShowAddApp(false);
          setEditingApp(null);
        }}
        onSave={async (saved) => {
          setShowAddApp(false);
          setEditingApp(null);
          await saveApp(saved);
        }}
      />

      <ShopTitleModal
        visible={showEditTitle}
        initialTitle={snapshot.shopTitle}
        onClose={() => setShowEditTitle(false)}
        onSave={async (newTitle) => {
          setShowEditTitle(false);
          await saveShopTitle(newTitle);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scrollContent: {
    paddingHorizontal: 16,
    gap: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  titleWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  titleText: {
    color: GlassPalette.TextPrimary,
    fontSize: 22,
    fontWeight: '700',
    flexShrink: 1,
  },
  editIconBtn: {
    marginLeft: 8,
    padding: 4,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  addAppBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(139, 92, 246, 0.28)',
    borderWidth: 1,
    borderColor: GlassPalette.AuroraViolet,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  addAppText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 11,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    color: GlassPalette.TextPrimary,
    fontSize: 14,
    padding: 0,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    color: GlassPalette.TextPrimary,
    fontSize: 16,
    fontWeight: '600',
  },
  roleTag: {
    fontSize: 12,
    fontWeight: '600',
  },
  emptyBox: {
    padding: 24,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: {
    color: GlassPalette.TextPrimary,
    fontWeight: '600',
    textAlign: 'center',
  },
  emptySub: {
    color: GlassPalette.TextMuted,
    fontSize: 13,
    textAlign: 'center',
  },
  gridRow: {
    flexDirection: 'row',
    gap: 12,
  },
  gridCol: {
    flex: 1,
  },
  tileBody: {
    padding: 14,
  },
  tileTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  appIconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  adminMiniRow: {
    flexDirection: 'row',
    gap: 4,
  },
  miniBtn: {
    padding: 4,
  },
  countPill: {
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: 99,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  countPillText: {
    color: GlassPalette.TextPrimary,
    fontSize: 11,
    fontWeight: '500',
  },
  appName: {
    marginTop: 12,
    color: GlassPalette.TextPrimary,
    fontSize: 17,
    fontWeight: '700',
  },
  appSubtitle: {
    marginTop: 2,
    color: GlassPalette.TextSecondary,
    fontSize: 12,
  },
  priceHint: {
    marginTop: 10,
    color: GlassPalette.PriceGold,
    fontSize: 13,
    fontWeight: '600',
  },
  matchSection: {
    gap: 10,
    marginTop: 4,
  },
  matchRow: {
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  matchTitle: {
    color: GlassPalette.TextPrimary,
    fontWeight: '600',
    fontSize: 14,
  },
  matchMeta: {
    color: GlassPalette.TextSecondary,
    fontSize: 12,
    marginTop: 4,
  },
  matchPrice: {
    color: GlassPalette.PriceGold,
    fontWeight: '700',
    fontSize: 14,
  },
});
