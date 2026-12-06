import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { BackHandler, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  GlassPalette,
  LiquidGlassBackground,
  LiquidGlassBottomNavBar,
  LiquidNavItem,
} from './src/components/LiquidGlass';
import { ShopProvider, useShop } from './src/context/ShopContext';
import { AppDetailScreen } from './src/screens/AppDetailScreen';
import { LoginScreen, RegisterScreen } from './src/screens/AuthScreens';
import { ContactScreen } from './src/screens/ContactScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { MainTab } from './src/types/models';

const TAB_ORDER: MainTab[] = ['HOME', 'CONTACT', 'LOGIN', 'REGISTER'];

function AppShell() {
  const insets = useSafeAreaInsets();
  const {
    snapshot,
    currentUser,
    selectedTab,
    selectedAppId,
    statusBanner,
    errorBanner,
    selectTab,
    closeAppDetail,
    clearMessages,
  } = useShop();

  const selectedApp = snapshot.apps.find((a) => a.appId === selectedAppId) ?? null;

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (selectedApp) {
        closeAppDetail();
        return true;
      }
      if (selectedTab !== 'HOME') {
        selectTab('HOME');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [closeAppDetail, selectTab, selectedApp, selectedTab]);

  const navItems: LiquidNavItem[] = [
    { id: 'HOME', label: 'Trang chủ', icon: 'home' },
    { id: 'CONTACT', label: 'Liên hệ', icon: 'call' },
    {
      id: 'LOGIN',
      label: 'Đăng nhập',
      icon: 'log-in',
      showActiveDot: currentUser !== null,
    },
    { id: 'REGISTER', label: 'Đăng ký', icon: 'person-add' },
  ];

  const bannerText = errorBanner || statusBanner;
  const isError = errorBanner !== null;

  return (
    <LiquidGlassBackground>
      <StatusBar style="light" />
      <View style={styles.root}>
        {selectedTab === 'HOME' && selectedApp ? (
          <AppDetailScreen app={selectedApp} />
        ) : selectedTab === 'HOME' ? (
          <HomeScreen />
        ) : selectedTab === 'CONTACT' ? (
          <ContactScreen />
        ) : selectedTab === 'LOGIN' ? (
          <LoginScreen />
        ) : (
          <RegisterScreen />
        )}

        {bannerText && (
          <Pressable
            onPress={clearMessages}
            style={[
              styles.banner,
              {
                top: insets.top + 8,
                backgroundColor: isError ? 'rgba(127, 29, 29, 0.94)' : 'rgba(6, 78, 59, 0.94)',
                borderColor: isError ? GlassPalette.DangerRed : GlassPalette.SuccessGreen,
              },
            ]}
          >
            <Ionicons
              name={isError ? 'alert-circle' : 'checkmark-circle'}
              size={18}
              color="#FFFFFF"
            />
            <Text style={styles.bannerText}>{bannerText}</Text>
          </Pressable>
        )}

        <LiquidGlassBottomNavBar
          items={navItems}
          selectedIndex={TAB_ORDER.indexOf(selectedTab)}
          onSelect={(idx) => selectTab(TAB_ORDER[idx])}
        />
      </View>
    </LiquidGlassBackground>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ShopProvider>
        <AppShell />
      </ShopProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  banner: {
    position: 'absolute',
    left: 16,
    right: 16,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  bannerText: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '500',
  },
});
