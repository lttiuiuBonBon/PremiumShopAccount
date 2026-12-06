import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import React, { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ContactEditorModal } from '../components/AdminModals';
import {
  GlassPalette,
  LiquidGlassCard,
  SyncStatusButton,
} from '../components/LiquidGlass';
import { useShop } from '../context/ShopContext';
import { ContactItem } from '../types/models';

function iconForContactType(type: string): keyof typeof Ionicons.glyphMap {
  switch (type.toLowerCase()) {
    case 'phone':
      return 'call';
    case 'facebook':
      return 'logo-facebook';
    case 'zalo':
      return 'chatbubbles';
    case 'telegram':
      return 'paper-plane';
    case 'email':
      return 'mail';
    default:
      return 'globe';
  }
}

export function ContactScreen() {
  const insets = useSafeAreaInsets();
  const {
    snapshot,
    currentUser,
    syncButtonState,
    refreshFromSheet,
    saveContact,
    deleteContact,
  } = useShop();

  const isAdmin = currentUser?.role === 'admin';
  const [editingContact, setEditingContact] = useState<ContactItem | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (item: ContactItem) => {
    await Clipboard.setStringAsync(item.value);
    setCopiedId(item.contactId);
    setTimeout(() => setCopiedId((prev) => (prev === item.contactId ? null : prev)), 1500);
  };

  const handleOpen = async (item: ContactItem) => {
    const url = item.actionUrl.trim();
    if (url) {
      try {
        const supported = await Linking.canOpenURL(url);
        if (supported) {
          await Linking.openURL(url);
          return;
        }
      } catch {
        // Fallback to copy
      }
    }
    await handleCopy(item);
  };

  return (
    <View style={styles.flex}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: insets.top + 14, paddingBottom: insets.bottom + 114 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerRow}>
          <View style={styles.flex}>
            <Text style={styles.title}>Thông tin liên hệ</Text>
            <Text style={styles.subtitle}>
              Liên hệ trực tiếp chủ shop để mua tài khoản & bảo hành
            </Text>
          </View>

          <View style={styles.actions}>
            {isAdmin && (
              <Pressable onPress={() => setShowAdd(true)} style={styles.addBtn}>
                <Ionicons name="add" size={16} color="#FFFFFF" />
                <Text style={styles.addText}>Thêm</Text>
              </Pressable>
            )}
            <SyncStatusButton
              status={syncButtonState}
              onPress={() => refreshFromSheet(true)}
            />
          </View>
        </View>

        {snapshot.contacts.length === 0 ? (
          <LiquidGlassCard>
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>Chưa có thông tin liên hệ trong Google Sheet</Text>
            </View>
          </LiquidGlassCard>
        ) : (
          snapshot.contacts.map((item) => (
            <LiquidGlassCard
              key={item.contactId}
              cornerRadius={22}
              onPress={() => handleOpen(item)}
            >
              <View style={styles.cardRow}>
                <View style={styles.iconBox}>
                  <Ionicons
                    name={iconForContactType(item.iconType)}
                    size={21}
                    color={GlassPalette.AuroraCyan}
                  />
                </View>

                <View style={styles.flex}>
                  <Text style={styles.label}>{item.label}</Text>
                  <Text style={styles.value}>{item.value}</Text>
                </View>

                <Pressable onPress={() => handleCopy(item)} style={styles.iconBtn}>
                  <Ionicons
                    name={copiedId === item.contactId ? 'checkmark' : 'copy-outline'}
                    size={18}
                    color={
                      copiedId === item.contactId
                        ? GlassPalette.SuccessGreen
                        : GlassPalette.TextSecondary
                    }
                  />
                </Pressable>

                {item.actionUrl ? (
                  <Ionicons name="open-outline" size={18} color={GlassPalette.AuroraCyan} />
                ) : null}

                {isAdmin && (
                  <>
                    <Pressable onPress={() => setEditingContact(item)} style={styles.iconBtn}>
                      <Ionicons name="pencil" size={18} color={GlassPalette.AuroraCyan} />
                    </Pressable>
                    <Pressable
                      onPress={() => deleteContact(item.contactId)}
                      style={styles.iconBtn}
                    >
                      <Ionicons
                        name="trash-outline"
                        size={18}
                        color={GlassPalette.DangerRed}
                      />
                    </Pressable>
                  </>
                )}
              </View>
            </LiquidGlassCard>
          ))
        )}
      </ScrollView>

      <ContactEditorModal
        visible={showAdd || editingContact !== null}
        initial={editingContact}
        onClose={() => {
          setShowAdd(false);
          setEditingContact(null);
        }}
        onSave={async (saved) => {
          setShowAdd(false);
          setEditingContact(null);
          await saveContact(saved);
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
  title: {
    color: GlassPalette.TextPrimary,
    fontSize: 23,
    fontWeight: '700',
  },
  subtitle: {
    color: GlassPalette.TextSecondary,
    fontSize: 13,
    marginTop: 4,
  },
  actions: {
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
    paddingVertical: 8,
  },
  addText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  emptyBox: {
    padding: 24,
    alignItems: 'center',
  },
  emptyText: {
    color: GlassPalette.TextPrimary,
    fontWeight: '500',
  },
  cardRow: {
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(56, 189, 248, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    color: GlassPalette.TextMuted,
    fontSize: 12,
  },
  value: {
    color: GlassPalette.TextPrimary,
    fontSize: 15,
    fontWeight: '600',
    marginTop: 2,
  },
  iconBtn: {
    padding: 6,
  },
});
