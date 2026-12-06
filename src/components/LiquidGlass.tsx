import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  LayoutChangeEvent,
  Platform,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SyncButtonState } from '../types/models';

export const GlassPalette = {
  BgDeep: '#060B18',
  BgMid: '#0C152B',
  AuroraCyan: '#38BDF8',
  AuroraViolet: '#8B5CF6',
  AuroraPink: '#EC4899',
  TextPrimary: '#F8FAFC',
  TextSecondary: '#B8C7E0',
  TextMuted: '#7D90B2',
  PriceGold: '#FBBF24',
  SuccessGreen: '#34D399',
  DangerRed: '#F87171',
};

export function hexWithAlpha(hex: string, alpha: number): string {
  const cleaned = hex.replace('#', '').trim();
  if (cleaned.length !== 6) return `rgba(56, 189, 248, ${alpha})`;
  const r = parseInt(cleaned.slice(0, 2), 16);
  const g = parseInt(cleaned.slice(2, 4), 16);
  const b = parseInt(cleaned.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) {
    return `rgba(56, 189, 248, ${alpha})`;
  }
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function LiquidGlassBackground({ children }: { children: React.ReactNode }) {
  return (
    <View style={styles.bgRoot}>
      <LinearGradient
        colors={[GlassPalette.BgDeep, GlassPalette.BgMid, '#070C1A']}
        style={StyleSheet.absoluteFill}
      />
      <View style={[styles.auroraOrb, styles.orbCyan]} pointerEvents="none" />
      <View style={[styles.auroraOrb, styles.orbViolet]} pointerEvents="none" />
      <View style={[styles.auroraOrb, styles.orbPink]} pointerEvents="none" />
      {children}
    </View>
  );
}

interface LiquidGlassCardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  cornerRadius?: number;
  tintColor?: string;
  onPress?: () => void;
}

export function LiquidGlassCard({
  children,
  style,
  cornerRadius = 22,
  tintColor = '#FFFFFF',
  onPress,
}: LiquidGlassCardProps) {
  const cardContent = (
    <View
      style={[
        styles.cardBase,
        {
          borderRadius: cornerRadius,
          borderColor: hexWithAlpha(tintColor, 0.28),
        },
        style,
      ]}
    >
      {Platform.OS === 'ios' && (
        <BlurView intensity={26} tint="dark" style={StyleSheet.absoluteFill} />
      )}
      <LinearGradient
        colors={[hexWithAlpha(tintColor, 0.16), hexWithAlpha(tintColor, 0.05)]}
        style={StyleSheet.absoluteFill}
      />
      <View style={[styles.specularTop, { borderRadius: cornerRadius }]} pointerEvents="none" />
      {children}
    </View>
  );

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [pressed && { opacity: 0.86, transform: [{ scale: 0.99 }] }]}
      >
        {cardContent}
      </Pressable>
    );
  }
  return cardContent;
}

export function SyncStatusButton({
  status,
  onPress,
}: {
  status: SyncButtonState;
  onPress: () => void;
}) {
  const tint =
    status === 'SUCCESS'
      ? GlassPalette.SuccessGreen
      : status === 'ERROR'
        ? GlassPalette.DangerRed
        : '#FFFFFF';

  return (
    <LiquidGlassCard cornerRadius={14} tintColor={tint} onPress={onPress}>
      <View style={styles.syncBtn}>
        {status === 'SYNCING' ? (
          <ActivityIndicator size="small" color={GlassPalette.AuroraCyan} />
        ) : status === 'SUCCESS' ? (
          <Ionicons name="checkmark" size={22} color={GlassPalette.SuccessGreen} />
        ) : status === 'ERROR' ? (
          <Ionicons name="close" size={22} color={GlassPalette.DangerRed} />
        ) : (
          <Ionicons name="refresh" size={20} color="#FFFFFF" />
        )}
      </View>
    </LiquidGlassCard>
  );
}

export interface LiquidNavItem {
  id: string;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  showActiveDot?: boolean;
}

export function LiquidGlassBottomNavBar({
  items,
  selectedIndex,
  onSelect,
}: {
  items: LiquidNavItem[];
  selectedIndex: number;
  onSelect: (index: number) => void;
}) {
  const insets = useSafeAreaInsets();
  const [barWidth, setBarWidth] = useState(0);
  const slideAnim = useRef(new Animated.Value(0)).current;

  const innerPadding = 6;
  const tabWidth = barWidth > 0 ? (barWidth - innerPadding * 2) / Math.max(items.length, 1) : 0;

  useEffect(() => {
    if (tabWidth <= 0) return;
    Animated.spring(slideAnim, {
      toValue: tabWidth * selectedIndex,
      damping: 16,
      stiffness: 170,
      mass: 0.9,
      useNativeDriver: true,
    }).start();
  }, [selectedIndex, slideAnim, tabWidth]);

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w !== barWidth) {
      setBarWidth(w);
      const tw = (w - innerPadding * 2) / Math.max(items.length, 1);
      slideAnim.setValue(tw * selectedIndex);
    }
  };

  return (
    <View
      style={[
        styles.navWrapper,
        { paddingBottom: Math.max(insets.bottom, 10) },
      ]}
      pointerEvents="box-none"
    >
      <View style={styles.navCapsule} onLayout={handleLayout}>
        <BlurView
          intensity={Platform.OS === 'ios' ? 58 : 35}
          tint="dark"
          style={StyleSheet.absoluteFill}
        />
        <LinearGradient
          colors={['rgba(26, 37, 64, 0.78)', 'rgba(14, 23, 44, 0.90)']}
          style={StyleSheet.absoluteFill}
        />
        <LinearGradient
          colors={['rgba(255, 255, 255, 0.16)', 'rgba(255, 255, 255, 0.03)', 'rgba(255, 255, 255, 0.08)']}
          style={StyleSheet.absoluteFill}
        />

        {tabWidth > 0 && (
          <Animated.View
            style={[
              styles.droplet,
              {
                width: tabWidth - 4,
                transform: [{ translateX: slideAnim }],
              },
            ]}
          >
            <LinearGradient
              colors={[
                'rgba(255, 255, 255, 0.28)',
                'rgba(56, 189, 248, 0.18)',
                'rgba(255, 255, 255, 0.10)',
              ]}
              style={StyleSheet.absoluteFill}
            />
          </Animated.View>
        )}

        <View style={styles.navRow}>
          {items.map((item, idx) => {
            const selected = idx === selectedIndex;
            const color = selected ? '#FFFFFF' : GlassPalette.TextSecondary;
            return (
              <Pressable
                key={item.id}
                style={styles.navItem}
                onPress={() => onSelect(idx)}
              >
                <View style={styles.iconWrap}>
                  <Ionicons name={item.icon} size={21} color={color} />
                  {item.showActiveDot && <View style={styles.activeDot} />}
                </View>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.navLabel,
                    { color, fontWeight: selected ? '600' : '500' },
                  ]}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bgRoot: {
    flex: 1,
    backgroundColor: GlassPalette.BgDeep,
  },
  auroraOrb: {
    position: 'absolute',
    borderRadius: 999,
  },
  orbCyan: {
    width: 320,
    height: 320,
    top: -60,
    left: -70,
    backgroundColor: 'rgba(56, 189, 248, 0.16)',
  },
  orbViolet: {
    width: 360,
    height: 360,
    top: '32%',
    right: -120,
    backgroundColor: 'rgba(139, 92, 246, 0.18)',
  },
  orbPink: {
    width: 300,
    height: 300,
    bottom: -40,
    left: 20,
    backgroundColor: 'rgba(236, 72, 153, 0.12)',
  },
  cardBase: {
    overflow: 'hidden',
    borderWidth: 1,
  },
  specularTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.35)',
  },
  syncBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navWrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 14,
    paddingTop: 6,
  },
  navCapsule: {
    height: 70,
    borderRadius: 35,
    overflow: 'hidden',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.38)',
    padding: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.45,
    shadowRadius: 18,
    elevation: 12,
  },
  droplet: {
    position: 'absolute',
    top: 6,
    bottom: 6,
    left: 8,
    borderRadius: 28,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.55)',
  },
  navRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  navItem: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrap: {
    position: 'relative',
  },
  activeDot: {
    position: 'absolute',
    top: -2,
    right: -5,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: GlassPalette.SuccessGreen,
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  navLabel: {
    fontSize: 11,
    marginTop: 3,
  },
});
