import { Ionicons } from '@expo/vector-icons';
import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChangePasswordModal, EditNameModal } from '../components/AdminModals';
import { GlassPalette, LiquidGlassCard } from '../components/LiquidGlass';
import { AppConfig } from '../config/appConfig';
import { useShop } from '../context/ShopContext';

function AuthField({
  label,
  value,
  onChangeText,
  secureTextEntry = false,
  autoCapitalize = 'none',
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  secureTextEntry?: boolean;
  autoCapitalize?: 'none' | 'words';
}) {
  const [hidden, setHidden] = useState(secureTextEntry);

  return (
    <View style={styles.fieldGroup}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={styles.inputRow}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={secureTextEntry && hidden}
          autoCapitalize={autoCapitalize}
          placeholderTextColor={GlassPalette.TextMuted}
          style={styles.input}
        />
        {secureTextEntry && (
          <Pressable onPress={() => setHidden(!hidden)} style={styles.eyeBtn}>
            <Ionicons
              name={hidden ? 'eye' : 'eye-off'}
              size={18}
              color={GlassPalette.TextSecondary}
            />
          </Pressable>
        )}
      </View>
    </View>
  );
}

export function LoginScreen() {
  const insets = useSafeAreaInsets();
  const {
    snapshot,
    currentUser,
    localAvatarUri,
    isAuthLoading,
    isProfileUpdating,
    isSyncing,
    appsScriptUrl,
    login,
    logout,
    updateFullName,
    changePassword,
    uploadAvatar,
    saveAppsScriptUrl,
    selectTab,
  } = useShop();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showEditName, setShowEditName] = useState(false);
  const [showChangePw, setShowChangePw] = useState(false);
  const [showUrlEditor, setShowUrlEditor] = useState(false);
  const [urlInput, setUrlInput] = useState(appsScriptUrl);

  const pickAndUploadAvatar = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Cần cấp quyền', 'Vui lòng cấp quyền truy cập Thư viện ảnh để đổi avatar.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });
    if (result.canceled || !result.assets[0]) return;

    const manipulated = await ImageManipulator.manipulateAsync(
      result.assets[0].uri,
      [{ resize: { width: 512 } }],
      { compress: 0.82, format: ImageManipulator.SaveFormat.JPEG, base64: true }
    );
    if (manipulated.base64) {
      await uploadAvatar(manipulated.base64, manipulated.uri);
    }
  };

  const isAdmin = currentUser?.role === 'admin';
  const avatarSrc = localAvatarUri || currentUser?.avatarUrl || '';

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.flex}
    >
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 114 },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {!currentUser ? (
          <>
            <View>
              <Text style={styles.title}>Đăng nhập</Text>
              <Text style={styles.subtitle}>
                Khách hàng có thể xem giá trực tiếp hoặc đăng nhập bằng tài khoản đã tạo.
              </Text>
            </View>

            <LiquidGlassCard cornerRadius={24}>
              <View style={styles.cardBody}>
                <AuthField label="Tên đăng nhập" value={username} onChangeText={setUsername} />
                <AuthField
                  label="Mật khẩu"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                />

                <Pressable
                  onPress={() => login(username, password)}
                  disabled={isAuthLoading}
                  style={styles.primaryBtn}
                >
                  {isAuthLoading ? (
                    <ActivityIndicator color="#04121F" />
                  ) : (
                    <>
                      <Ionicons name="log-in-outline" size={19} color="#04121F" />
                      <Text style={styles.primaryBtnText}>Đăng nhập</Text>
                    </>
                  )}
                </Pressable>

                <View style={styles.switchRow}>
                  <Text style={styles.switchHint}>Chưa có tài khoản? </Text>
                  <Pressable onPress={() => selectTab('REGISTER')}>
                    <Text style={styles.switchLink}>Đăng ký ngay</Text>
                  </Pressable>
                </View>
              </View>
            </LiquidGlassCard>
          </>
        ) : (
          <>
            <LiquidGlassCard
              cornerRadius={24}
              tintColor={isAdmin ? GlassPalette.AuroraViolet : GlassPalette.AuroraCyan}
            >
              <View style={styles.cardBody}>
                <View style={styles.profileTop}>
                  <Pressable
                    onPress={pickAndUploadAvatar}
                    disabled={isProfileUpdating}
                    style={styles.avatarWrap}
                  >
                    <View style={styles.avatarCircle}>
                      {avatarSrc ? (
                        <Image source={{ uri: avatarSrc }} style={styles.avatarImage} />
                      ) : (
                        <Ionicons
                          name={isAdmin ? 'shield-checkmark' : 'person'}
                          size={30}
                          color="#FFFFFF"
                        />
                      )}
                      {isProfileUpdating && (
                        <View style={styles.avatarOverlay}>
                          <ActivityIndicator color={GlassPalette.AuroraCyan} />
                        </View>
                      )}
                    </View>
                    <View style={styles.cameraBadge}>
                      <Ionicons name="camera" size={12} color="#04121F" />
                    </View>
                  </Pressable>

                  <View style={styles.flex}>
                    <View style={styles.nameRow}>
                      <Text style={styles.profileName}>
                        {currentUser.fullName || currentUser.username}
                      </Text>
                      <Pressable onPress={() => setShowEditName(true)} style={styles.miniEdit}>
                        <Ionicons name="pencil" size={15} color={GlassPalette.AuroraCyan} />
                      </Pressable>
                    </View>
                    <Text
                      style={[
                        styles.roleLabel,
                        { color: isAdmin ? GlassPalette.PriceGold : GlassPalette.AuroraCyan },
                      ]}
                    >
                      {isAdmin
                        ? `Quản trị viên • @${currentUser.username}`
                        : `Khách hàng • @${currentUser.username}`}
                    </Text>
                    <Text style={styles.avatarHint}>Chạm vào ảnh để đổi avatar</Text>
                  </View>
                </View>

                {(currentUser.phone || currentUser.email) && (
                  <Text style={styles.contactMeta}>
                    {[
                      currentUser.phone ? `SĐT: ${currentUser.phone}` : '',
                      currentUser.email ? `Email: ${currentUser.email}` : '',
                    ]
                      .filter(Boolean)
                      .join(' • ')}
                  </Text>
                )}

                <View style={styles.profileActions}>
                  <Pressable
                    onPress={() => setShowEditName(true)}
                    disabled={isProfileUpdating}
                    style={styles.outlineBtn}
                  >
                    <Ionicons name="pencil" size={15} color={GlassPalette.AuroraCyan} />
                    <Text style={styles.outlineBtnText}>Đổi tên</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setShowChangePw(true)}
                    disabled={isProfileUpdating}
                    style={styles.outlineBtn}
                  >
                    <Ionicons name="key-outline" size={15} color={GlassPalette.AuroraCyan} />
                    <Text style={styles.outlineBtnText}>Đổi mật khẩu</Text>
                  </Pressable>
                </View>

                <Pressable onPress={logout} style={styles.logoutBtn}>
                  <Ionicons name="log-out-outline" size={18} color={GlassPalette.DangerRed} />
                  <Text style={styles.logoutText}>Đăng xuất</Text>
                </Pressable>
              </View>
            </LiquidGlassCard>

            {isAdmin ? (
              <>
                <LiquidGlassCard cornerRadius={22} tintColor={GlassPalette.AuroraViolet}>
                  <View style={styles.cardBody}>
                    <Text style={styles.adminTitle}>Bảng điều khiển Admin</Text>
                    <View style={styles.statRow}>
                      <View style={styles.statBox}>
                        <Text style={styles.statVal}>{snapshot.apps.length}</Text>
                        <Text style={styles.statLbl}>Ứng dụng</Text>
                      </View>
                      <View style={styles.statBox}>
                        <Text style={styles.statVal}>{snapshot.products.length}</Text>
                        <Text style={styles.statLbl}>Sản phẩm</Text>
                      </View>
                      <View style={styles.statBox}>
                        <Text style={styles.statVal}>{snapshot.contacts.length}</Text>
                        <Text style={styles.statLbl}>Liên hệ</Text>
                      </View>
                    </View>
                    <View style={styles.profileActions}>
                      <Pressable
                        onPress={() => selectTab('HOME')}
                        style={[styles.primaryBtn, styles.flex]}
                      >
                        <Text style={styles.primaryBtnText}>Quản lý Sản phẩm</Text>
                      </Pressable>
                      <Pressable
                        onPress={() => selectTab('CONTACT')}
                        style={[styles.violetBtn, styles.flex]}
                      >
                        <Text style={styles.violetBtnText}>Quản lý Liên hệ</Text>
                      </Pressable>
                    </View>
                  </View>
                </LiquidGlassCard>

                <LiquidGlassCard
                  cornerRadius={22}
                  onPress={() => setShowUrlEditor(!showUrlEditor)}
                >
                  <View style={styles.cardBody}>
                    <View style={styles.urlHeader}>
                      <View style={styles.urlTitleWrap}>
                        <Ionicons name="cloud-done" size={19} color={GlassPalette.AuroraCyan} />
                        <Text style={styles.urlTitle}>Đã liên kết Google Sheet</Text>
                      </View>
                      <Text style={styles.switchLink}>
                        {showUrlEditor ? 'Ẩn' : 'Cập nhật URL'}
                      </Text>
                    </View>
                    {showUrlEditor && (
                      <>
                        <AuthField
                          label="URL Web App Apps Script"
                          value={urlInput}
                          onChangeText={setUrlInput}
                        />
                        <Pressable
                          onPress={() => saveAppsScriptUrl(urlInput)}
                          disabled={isSyncing}
                          style={styles.primaryBtn}
                        >
                          <Text style={styles.primaryBtnText}>Lưu & Đồng bộ</Text>
                        </Pressable>
                      </>
                    )}
                  </View>
                </LiquidGlassCard>
              </>
            ) : (
              <LiquidGlassCard cornerRadius={20}>
                <View style={styles.cardBody}>
                  <Text style={styles.adminTitle}>Tài khoản đã được đồng bộ</Text>
                  <Text style={styles.subtitle}>
                    Bạn có thể xem toàn bộ bảng giá ứng dụng và thông tin liên hệ của shop.
                  </Text>
                  <Pressable onPress={() => selectTab('HOME')} style={styles.primaryBtn}>
                    <Text style={styles.primaryBtnText}>Xem bảng giá ngay</Text>
                  </Pressable>
                </View>
              </LiquidGlassCard>
            )}
          </>
        )}
      </ScrollView>

      {currentUser && (
        <>
          <EditNameModal
            visible={showEditName}
            initialName={currentUser.fullName}
            onClose={() => setShowEditName(false)}
            onSave={async (newName) => {
              setShowEditName(false);
              await updateFullName(newName);
            }}
          />
          <ChangePasswordModal
            visible={showChangePw}
            onClose={() => setShowChangePw(false)}
            onSave={async (oldPw, newPw) => {
              setShowChangePw(false);
              await changePassword(oldPw, newPw);
            }}
          />
        </>
      )}
    </KeyboardAvoidingView>
  );
}

export function RegisterScreen() {
  const insets = useSafeAreaInsets();
  const { isAuthLoading, register, selectTab } = useShop();

  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const submit = () => {
    if (!fullName.trim() || !username.trim()) {
      setLocalError('Vui lòng nhập họ tên và tên đăng nhập');
      return;
    }
    if (password.length < AppConfig.MIN_PASSWORD_LENGTH) {
      setLocalError(`Mật khẩu cần tối thiểu ${AppConfig.MIN_PASSWORD_LENGTH} ký tự`);
      return;
    }
    if (password !== confirmPw) {
      setLocalError('Mật khẩu nhập lại không khớp');
      return;
    }
    setLocalError(null);
    register(fullName, username, phone, email, password);
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.flex}
    >
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 114 },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View>
          <Text style={styles.title}>Đăng ký tài khoản</Text>
          <Text style={styles.subtitle}>
            Tài khoản khách hàng mới sẽ được lưu vào file Google Sheet riêng.
          </Text>
        </View>

        <LiquidGlassCard cornerRadius={24}>
          <View style={styles.cardBody}>
            <AuthField
              label="Họ và tên *"
              value={fullName}
              onChangeText={(v) => {
                setFullName(v);
                setLocalError(null);
              }}
              autoCapitalize="words"
            />
            <AuthField
              label="Tên đăng nhập *"
              value={username}
              onChangeText={(v) => {
                setUsername(v);
                setLocalError(null);
              }}
            />
            <AuthField label="Số điện thoại" value={phone} onChangeText={setPhone} />
            <AuthField label="Email" value={email} onChangeText={setEmail} />
            <AuthField
              label={`Mật khẩu (>= ${AppConfig.MIN_PASSWORD_LENGTH} ký tự) *`}
              value={password}
              onChangeText={(v) => {
                setPassword(v);
                setLocalError(null);
              }}
              secureTextEntry
            />
            <AuthField
              label="Nhập lại mật khẩu *"
              value={confirmPw}
              onChangeText={(v) => {
                setConfirmPw(v);
                setLocalError(null);
              }}
              secureTextEntry
            />

            {localError && <Text style={styles.errorText}>{localError}</Text>}

            <Pressable onPress={submit} disabled={isAuthLoading} style={styles.primaryBtn}>
              {isAuthLoading ? (
                <ActivityIndicator color="#04121F" />
              ) : (
                <>
                  <Ionicons name="person-add-outline" size={18} color="#04121F" />
                  <Text style={styles.primaryBtnText}>Tạo tài khoản</Text>
                </>
              )}
            </Pressable>

            <View style={styles.switchRow}>
              <Text style={styles.switchHint}>Đã có tài khoản? </Text>
              <Pressable onPress={() => selectTab('LOGIN')}>
                <Text style={styles.switchLink}>Đăng nhập</Text>
              </Pressable>
            </View>
          </View>
        </LiquidGlassCard>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scrollContent: {
    paddingHorizontal: 16,
    gap: 14,
  },
  title: {
    color: GlassPalette.TextPrimary,
    fontSize: 24,
    fontWeight: '700',
  },
  subtitle: {
    color: GlassPalette.TextSecondary,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 4,
  },
  cardBody: {
    padding: 18,
    gap: 12,
  },
  fieldGroup: {
    gap: 5,
  },
  fieldLabel: {
    color: GlassPalette.TextSecondary,
    fontSize: 12,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.06)',
    paddingHorizontal: 12,
  },
  input: {
    flex: 1,
    color: GlassPalette.TextPrimary,
    fontSize: 14,
    paddingVertical: 11,
  },
  eyeBtn: {
    padding: 4,
  },
  primaryBtn: {
    height: 46,
    borderRadius: 15,
    backgroundColor: GlassPalette.AuroraCyan,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: {
    color: '#04121F',
    fontWeight: '700',
    fontSize: 14,
  },
  violetBtn: {
    height: 46,
    borderRadius: 15,
    backgroundColor: GlassPalette.AuroraViolet,
    alignItems: 'center',
    justifyContent: 'center',
  },
  violetBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 4,
  },
  switchHint: {
    color: GlassPalette.TextSecondary,
    fontSize: 13,
  },
  switchLink: {
    color: GlassPalette.AuroraCyan,
    fontSize: 13,
    fontWeight: '700',
  },
  profileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatarWrap: {
    width: 66,
    height: 66,
    position: 'relative',
  },
  avatarCircle: {
    width: 66,
    height: 66,
    borderRadius: 33,
    overflow: 'hidden',
    backgroundColor: 'rgba(56, 189, 248, 0.25)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  avatarOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: GlassPalette.AuroraCyan,
    borderWidth: 1.5,
    borderColor: GlassPalette.BgDeep,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  profileName: {
    color: GlassPalette.TextPrimary,
    fontSize: 18,
    fontWeight: '700',
    flexShrink: 1,
  },
  miniEdit: {
    padding: 3,
  },
  roleLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  avatarHint: {
    color: GlassPalette.TextMuted,
    fontSize: 11,
    marginTop: 2,
  },
  contactMeta: {
    color: GlassPalette.TextSecondary,
    fontSize: 12,
  },
  profileActions: {
    flexDirection: 'row',
    gap: 8,
  },
  outlineBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  outlineBtnText: {
    color: GlassPalette.TextPrimary,
    fontSize: 12,
    fontWeight: '600',
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(248, 113, 113, 0.45)',
  },
  logoutText: {
    color: GlassPalette.DangerRed,
    fontWeight: '600',
  },
  adminTitle: {
    color: GlassPalette.TextPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  statRow: {
    flexDirection: 'row',
    gap: 8,
  },
  statBox: {
    flex: 1,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    paddingVertical: 10,
    alignItems: 'center',
  },
  statVal: {
    color: GlassPalette.PriceGold,
    fontSize: 18,
    fontWeight: '700',
  },
  statLbl: {
    color: GlassPalette.TextSecondary,
    fontSize: 11,
  },
  urlHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  urlTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  urlTitle: {
    color: GlassPalette.TextPrimary,
    fontSize: 15,
    fontWeight: '600',
  },
  errorText: {
    color: GlassPalette.DangerRed,
    fontSize: 12,
  },
});
