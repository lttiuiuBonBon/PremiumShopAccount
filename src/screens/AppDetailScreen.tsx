import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppEditorModal, ProductEditorModal } from '../components/AdminModals';
import {
  GlassPalette,
  hexWithAlpha,
  LiquidGlassCard,
  SyncStatusButton,
} from '../components/LiquidGlass';
import { useShop } from '../context/ShopContext';
import { ProductItem, ShopApp } from '../types/models';

export function AppDetailScreen({ app }: { app: ShopApp }) {
  const insets = useSafeAreaInsets();
  const {
    snapshot,
    currentUser,
    syncButtonState,
    closeAppDetail,
    refreshFromSheet,
    selectTab,
    saveApp,
    saveProduct,
    deleteProduct,
  } = useShop();

  const isAdmin = currentUser?.role === 'admin';
  const accent = app.accentColor || GlassPalette.AuroraCyan;
  const products = snapshot.products.filter((p) => p.appId === app.appId);

  const [editingProduct, setEditingProduct] = useState<ProductItem | null>(null);
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [showEditApp, setShowEditApp] = useState(false);

  return (
    <View style={styles.flex}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 114 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerRow}>
          <View style={styles.leftHeader}>
            <LiquidGlassCard cornerRadius={14} onPress={closeAppDetail}>
              <View style={styles.backBtn}>
                <Ionicons name="arrow-back" size={21} color="#FFFFFF" />
              </View>
            </LiquidGlassCard>
            <View style={styles.titleCol}>
              <Text style={styles.appTitle}>{app.appName}</Text>
              {app.subtitle ? <Text style={styles.appSub}>{app.subtitle}</Text> : null}
            </View>
          </View>

          <View style={styles.rightHeader}>
            {isAdmin && (
              <Pressable onPress={() => setShowAddProduct(true)} style={styles.addBtn}>
                <Ionicons name="add" size={16} color="#FFFFFF" />
                <Text style={styles.addBtnText}>Thêm gói</Text>
              </Pressable>
            )}
            <SyncStatusButton
              status={syncButtonState}
              onPress={() => refreshFromSheet(true)}
            />
          </View>
        </View>

        <LiquidGlassCard cornerRadius={22} tintColor={accent}>
          <View style={styles.descCard}>
            <View style={styles.descHeader}>
              <View style={styles.descTitleRow}>
                <Ionicons name="information-circle" size={18} color={accent} />
                <Text style={styles.descTitle}>Mô tả sản phẩm</Text>
              </View>
              {isAdmin && (
                <Pressable onPress={() => setShowEditApp(true)}>
                  <Text style={styles.editLink}>Sửa mô tả</Text>
                </Pressable>
              )}
            </View>
            <Text style={styles.descText}>
              {app.description || 'Chưa có mô tả chi tiết cho mục này.'}
            </Text>
          </View>
        </LiquidGlassCard>

        <Text style={styles.sectionTitle}>Bảng giá gói tài khoản ({products.length})</Text>

        {products.length === 0 ? (
          <LiquidGlassCard>
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>
                Chưa có gói sản phẩm nào trong mục {app.appName}
              </Text>
              {isAdmin && (
                <Text style={styles.emptyHint}>
                  + Nhấn &apos;Thêm gói&apos; ở góc trên để thêm sản phẩm
                </Text>
              )}
            </View>
          </LiquidGlassCard>
        ) : (
          products.map((product) => (
            <LiquidGlassCard key={product.productId} cornerRadius={22} tintColor={accent}>
              <View style={styles.productBody}>
                <View style={styles.productTop}>
                  <Text style={styles.productName}>{product.name}</Text>
                  <View style={styles.priceBadge}>
                    <Text style={styles.priceText}>{product.price}</Text>
                  </View>
                </View>

                <View style={styles.pillsRow}>
                  <View style={styles.infoPill}>
                    <Ionicons name="time-outline" size={16} color={GlassPalette.AuroraCyan} />
                    <View style={styles.flex}>
                      <Text style={styles.pillLabel}>HSD</Text>
                      <Text style={styles.pillValue}>{product.duration || '-'}</Text>
                    </View>
                  </View>

                  <View style={styles.infoPill}>
                    <Ionicons
                      name="shield-checkmark-outline"
                      size={16}
                      color={GlassPalette.AuroraCyan}
                    />
                    <View style={styles.flex}>
                      <Text style={styles.pillLabel}>Bảo hành</Text>
                      <Text style={styles.pillValue}>{product.warranty || '-'}</Text>
                    </View>
                  </View>
                </View>

                {product.note ? (
                  <Text style={styles.noteText}>Ghi chú: {product.note}</Text>
                ) : null}

                <View style={styles.productFooter}>
                  <Pressable
                    onPress={() => selectTab('CONTACT')}
                    style={[
                      styles.orderBtn,
                      {
                        backgroundColor: hexWithAlpha(accent, 0.22),
                        borderColor: hexWithAlpha(accent, 0.55),
                      },
                    ]}
                  >
                    <Ionicons name="headset" size={15} color="#FFFFFF" />
                    <Text style={styles.orderText}>Liên hệ đặt mua</Text>
                  </Pressable>

                  {isAdmin && (
                    <View style={styles.adminBtns}>
                      <Pressable
                        onPress={() => setEditingProduct(product)}
                        style={styles.iconBtn}
                      >
                        <Ionicons name="pencil" size={18} color={GlassPalette.AuroraCyan} />
                      </Pressable>
                      <Pressable
                        onPress={() => deleteProduct(product.productId)}
                        style={styles.iconBtn}
                      >
                        <Ionicons
                          name="trash-outline"
                          size={18}
                          color={GlassPalette.DangerRed}
                        />
                      </Pressable>
                    </View>
                  )}
                </View>
              </View>
            </LiquidGlassCard>
          ))
        )}
      </ScrollView>

      <ProductEditorModal
        visible={showAddProduct || editingProduct !== null}
        appId={app.appId}
        initial={editingProduct}
        onClose={() => {
          setShowAddProduct(false);
          setEditingProduct(null);
        }}
        onSave={async (saved) => {
          setShowAddProduct(false);
          setEditingProduct(null);
          await saveProduct(saved);
        }}
      />

      <AppEditorModal
        visible={showEditApp}
        initial={app}
        onClose={() => setShowEditApp(false)}
        onSave={async (saved) => {
          setShowEditApp(false);
          await saveApp(saved);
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
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  leftHeader: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleCol: {
    flex: 1,
  },
  appTitle: {
    color: GlassPalette.TextPrimary,
    fontSize: 21,
    fontWeight: '700',
  },
  appSub: {
    color: GlassPalette.TextSecondary,
    fontSize: 12,
  },
  rightHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(139, 92, 246, 0.28)',
    borderWidth: 1,
    borderColor: GlassPalette.AuroraViolet,
    borderRadius: 14,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  addBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  descCard: {
    padding: 16,
    gap: 8,
  },
  descHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  descTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  descTitle: {
    color: GlassPalette.TextPrimary,
    fontSize: 15,
    fontWeight: '600',
  },
  editLink: {
    color: GlassPalette.AuroraCyan,
    fontSize: 12,
    fontWeight: '600',
  },
  descText: {
    color: GlassPalette.TextSecondary,
    fontSize: 14,
    lineHeight: 20,
  },
  sectionTitle: {
    color: GlassPalette.TextPrimary,
    fontSize: 16,
    fontWeight: '600',
  },
  emptyBox: {
    padding: 24,
    alignItems: 'center',
    gap: 8,
  },
  emptyText: {
    color: GlassPalette.TextSecondary,
    textAlign: 'center',
  },
  emptyHint: {
    color: GlassPalette.AuroraCyan,
    fontSize: 13,
    fontWeight: '500',
    textAlign: 'center',
  },
  productBody: {
    padding: 16,
    gap: 10,
  },
  productTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  productName: {
    flex: 1,
    color: GlassPalette.TextPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  priceBadge: {
    backgroundColor: 'rgba(251, 191, 36, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.6)',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  priceText: {
    color: GlassPalette.PriceGold,
    fontWeight: '800',
    fontSize: 14,
  },
  pillsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  infoPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  pillLabel: {
    color: GlassPalette.TextMuted,
    fontSize: 10,
  },
  pillValue: {
    color: GlassPalette.TextPrimary,
    fontSize: 12,
    fontWeight: '600',
  },
  noteText: {
    color: GlassPalette.TextMuted,
    fontSize: 12,
  },
  productFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  orderText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  adminBtns: {
    flexDirection: 'row',
    gap: 6,
  },
  iconBtn: {
    padding: 6,
  },
});
