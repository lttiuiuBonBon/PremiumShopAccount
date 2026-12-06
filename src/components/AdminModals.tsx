import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { AppConfig } from '../config/appConfig';
import { ContactItem, ProductItem, ShopApp } from '../types/models';
import { GlassPalette, LiquidGlassCard } from './LiquidGlass';

const COLOR_CHOICES = [
  '#FF0050',
  '#FF0000',
  '#E50914',
  '#1DB954',
  '#10A37F',
  '#00C4CC',
  '#38BDF8',
  '#1877F2',
  '#8B5CF6',
];
const ICON_CHOICES = ['tiktok', 'youtube', 'netflix', 'spotify', 'ai', 'design', 'video', 'default'];
const CONTACT_TYPES = ['phone', 'zalo', 'facebook', 'telegram', 'email', 'other'];

function GlassModalShell({
  visible,
  onClose,
  title,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.backdrop}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <LiquidGlassCard style={styles.dialogCard} cornerRadius={24}>
          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <View style={styles.dialogBody}>
              <Text style={styles.dialogTitle}>{title}</Text>
              {children}
            </View>
          </ScrollView>
        </LiquidGlassCard>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function ModalInput({
  label,
  value,
  onChangeText,
  multiline = false,
  secureTextEntry = false,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  multiline?: boolean;
  secureTextEntry?: boolean;
}) {
  return (
    <View style={styles.fieldGroup}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        multiline={multiline}
        secureTextEntry={secureTextEntry}
        placeholderTextColor={GlassPalette.TextMuted}
        style={[styles.input, multiline && styles.inputMultiline]}
      />
    </View>
  );
}

function ModalFooter({
  onCancel,
  onSave,
  saveLabel = 'Lưu lên Sheet',
}: {
  onCancel: () => void;
  onSave: () => void;
  saveLabel?: string;
}) {
  return (
    <View style={styles.footerRow}>
      <Pressable onPress={onCancel} style={styles.cancelBtn}>
        <Text style={styles.cancelText}>Hủy</Text>
      </Pressable>
      <Pressable onPress={onSave} style={styles.saveBtn}>
        <Text style={styles.saveText}>{saveLabel}</Text>
      </Pressable>
    </View>
  );
}

export function ShopTitleModal({
  visible,
  initialTitle,
  onClose,
  onSave,
}: {
  visible: boolean;
  initialTitle: string;
  onClose: () => void;
  onSave: (title: string) => void;
}) {
  const [title, setTitle] = useState(initialTitle);
  useEffect(() => {
    if (visible) setTitle(initialTitle);
  }, [initialTitle, visible]);

  return (
    <GlassModalShell visible={visible} onClose={onClose} title="Chỉnh sửa tên trang chủ">
      <ModalInput
        label="Tiêu đề hiển thị trên Trang chủ"
        value={title}
        onChangeText={setTitle}
      />
      <ModalFooter
        onCancel={onClose}
        onSave={() => {
          if (title.trim()) onSave(title.trim());
        }}
      />
    </GlassModalShell>
  );
}

export function AppEditorModal({
  visible,
  initial,
  onClose,
  onSave,
}: {
  visible: boolean;
  initial: ShopApp | null;
  onClose: () => void;
  onSave: (app: ShopApp) => void;
}) {
  const [appName, setAppName] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [description, setDescription] = useState('');
  const [accentColor, setAccentColor] = useState('#38BDF8');
  const [iconKey, setIconKey] = useState('default');

  useEffect(() => {
    if (!visible) return;
    setAppName(initial?.appName ?? '');
    setSubtitle(initial?.subtitle ?? '');
    setDescription(initial?.description ?? '');
    setAccentColor(initial?.accentColor ?? '#38BDF8');
    setIconKey(initial?.iconKey ?? 'default');
  }, [initial, visible]);

  return (
    <GlassModalShell
      visible={visible}
      onClose={onClose}
      title={initial ? `Chỉnh sửa ${initial.appName}` : 'Thêm ứng dụng mới'}
    >
      <ModalInput label="Tên ứng dụng (VD: TikTok, YouTube)" value={appName} onChangeText={setAppName} />
      <ModalInput label="Phụ đề ngắn" value={subtitle} onChangeText={setSubtitle} />
      <ModalInput
        label="Mô tả sản phẩm (hiển thị ở đầu trang)"
        value={description}
        onChangeText={setDescription}
        multiline
      />

      <Text style={styles.fieldLabel}>Màu nhấn</Text>
      <View style={styles.chipWrap}>
        {COLOR_CHOICES.map((hex) => {
          const selected = hex.toLowerCase() === accentColor.toLowerCase();
          return (
            <Pressable
              key={hex}
              onPress={() => setAccentColor(hex)}
              style={[
                styles.colorDot,
                { backgroundColor: hex },
                selected && styles.colorDotSelected,
              ]}
            />
          );
        })}
      </View>

      <Text style={styles.fieldLabel}>Biểu tượng</Text>
      <View style={styles.chipWrap}>
        {ICON_CHOICES.map((key) => {
          const selected = iconKey === key;
          return (
            <Pressable
              key={key}
              onPress={() => setIconKey(key)}
              style={[styles.chip, selected && styles.chipSelected]}
            >
              <Text style={styles.chipText}>{key}</Text>
            </Pressable>
          );
        })}
      </View>

      <ModalFooter
        onCancel={onClose}
        onSave={() => {
          if (!appName.trim()) return;
          onSave({
            appId: initial?.appId ?? '',
            appName: appName.trim(),
            subtitle: subtitle.trim(),
            description: description.trim(),
            accentColor,
            iconKey,
            sortOrder: initial?.sortOrder ?? 99,
          });
        }}
      />
    </GlassModalShell>
  );
}

export function ProductEditorModal({
  visible,
  appId,
  initial,
  onClose,
  onSave,
}: {
  visible: boolean;
  appId: string;
  initial: ProductItem | null;
  onClose: () => void;
  onSave: (p: ProductItem) => void;
}) {
  const [name, setName] = useState('');
  const [duration, setDuration] = useState('');
  const [warranty, setWarranty] = useState('');
  const [price, setPrice] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!visible) return;
    setName(initial?.name ?? '');
    setDuration(initial?.duration ?? '');
    setWarranty(initial?.warranty ?? '');
    setPrice(initial?.price ?? '');
    setNote(initial?.note ?? '');
  }, [initial, visible]);

  return (
    <GlassModalShell
      visible={visible}
      onClose={onClose}
      title={initial ? 'Chỉnh sửa sản phẩm' : 'Thêm gói sản phẩm'}
    >
      <ModalInput label="Tên sản phẩm" value={name} onChangeText={setName} />
      <ModalInput label="Hạn sử dụng (HSD) - VD: 1 Tháng" value={duration} onChangeText={setDuration} />
      <ModalInput label="Bảo hành - VD: Full 30 ngày" value={warranty} onChangeText={setWarranty} />
      <ModalInput label="Giá - VD: 49.000đ" value={price} onChangeText={setPrice} />
      <ModalInput label="Ghi chú thêm (tùy chọn)" value={note} onChangeText={setNote} />

      <ModalFooter
        onCancel={onClose}
        onSave={() => {
          if (!name.trim() || !price.trim()) return;
          onSave({
            productId: initial?.productId ?? '',
            appId: initial?.appId || appId,
            name: name.trim(),
            duration: duration.trim(),
            warranty: warranty.trim(),
            price: price.trim(),
            note: note.trim(),
            updatedAt: initial?.updatedAt ?? '',
          });
        }}
      />
    </GlassModalShell>
  );
}

export function ContactEditorModal({
  visible,
  initial,
  onClose,
  onSave,
}: {
  visible: boolean;
  initial: ContactItem | null;
  onClose: () => void;
  onSave: (c: ContactItem) => void;
}) {
  const [label, setLabel] = useState('');
  const [value, setValue] = useState('');
  const [actionUrl, setActionUrl] = useState('');
  const [iconType, setIconType] = useState('phone');

  useEffect(() => {
    if (!visible) return;
    setLabel(initial?.label ?? '');
    setValue(initial?.value ?? '');
    setActionUrl(initial?.actionUrl ?? '');
    setIconType(initial?.iconType ?? 'phone');
  }, [initial, visible]);

  return (
    <GlassModalShell
      visible={visible}
      onClose={onClose}
      title={initial ? 'Sửa thông tin liên hệ' : 'Thêm thông tin liên hệ'}
    >
      <ModalInput label="Tiêu đề (VD: Số điện thoại, Facebook)" value={label} onChangeText={setLabel} />
      <ModalInput label="Nội dung hiển thị" value={value} onChangeText={setValue} />
      <ModalInput label="Link mở nhanh (tel:..., https://...)" value={actionUrl} onChangeText={setActionUrl} />

      <Text style={styles.fieldLabel}>Loại biểu tượng</Text>
      <View style={styles.chipWrap}>
        {CONTACT_TYPES.map((t) => {
          const selected = iconType === t;
          return (
            <Pressable
              key={t}
              onPress={() => setIconType(t)}
              style={[styles.chip, selected && styles.chipSelected]}
            >
              <Text style={styles.chipText}>{t}</Text>
            </Pressable>
          );
        })}
      </View>

      <ModalFooter
        onCancel={onClose}
        onSave={() => {
          if (!label.trim() || !value.trim()) return;
          onSave({
            contactId: initial?.contactId ?? '',
            label: label.trim(),
            value: value.trim(),
            actionUrl: actionUrl.trim(),
            iconType,
            sortOrder: initial?.sortOrder ?? 99,
          });
        }}
      />
    </GlassModalShell>
  );
}

export function EditNameModal({
  visible,
  initialName,
  onClose,
  onSave,
}: {
  visible: boolean;
  initialName: string;
  onClose: () => void;
  onSave: (name: string) => void;
}) {
  const [name, setName] = useState(initialName);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      setName(initialName);
      setErr(null);
    }
  }, [initialName, visible]);

  return (
    <GlassModalShell visible={visible} onClose={onClose} title="Đổi tên hiển thị">
      <ModalInput
        label="Họ và tên mới"
        value={name}
        onChangeText={(v) => {
          setName(v);
          setErr(null);
        }}
      />
      {err && <Text style={styles.errorText}>{err}</Text>}
      <ModalFooter
        saveLabel="Lưu"
        onCancel={onClose}
        onSave={() => {
          if (!name.trim()) {
            setErr('Tên hiển thị không được để trống');
            return;
          }
          onSave(name.trim());
        }}
      />
    </GlassModalShell>
  );
}

export function ChangePasswordModal({
  visible,
  onClose,
  onSave,
}: {
  visible: boolean;
  onClose: () => void;
  onSave: (oldPw: string, newPw: string) => void;
}) {
  const [oldPw, setOldPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      setOldPw('');
      setNewPw('');
      setConfirmPw('');
      setErr(null);
    }
  }, [visible]);

  return (
    <GlassModalShell visible={visible} onClose={onClose} title="Đổi mật khẩu">
      <ModalInput
        label="Mật khẩu hiện tại"
        value={oldPw}
        onChangeText={(v) => {
          setOldPw(v);
          setErr(null);
        }}
        secureTextEntry
      />
      <ModalInput
        label={`Mật khẩu mới (>= ${AppConfig.MIN_PASSWORD_LENGTH} ký tự)`}
        value={newPw}
        onChangeText={(v) => {
          setNewPw(v);
          setErr(null);
        }}
        secureTextEntry
      />
      <ModalInput
        label="Nhập lại mật khẩu mới"
        value={confirmPw}
        onChangeText={(v) => {
          setConfirmPw(v);
          setErr(null);
        }}
        secureTextEntry
      />
      {err && <Text style={styles.errorText}>{err}</Text>}
      <ModalFooter
        saveLabel="Cập nhật"
        onCancel={onClose}
        onSave={() => {
          if (!oldPw) {
            setErr('Vui lòng nhập mật khẩu hiện tại');
            return;
          }
          if (newPw.length < AppConfig.MIN_PASSWORD_LENGTH) {
            setErr(`Mật khẩu mới cần tối thiểu ${AppConfig.MIN_PASSWORD_LENGTH} ký tự`);
            return;
          }
          if (newPw !== confirmPw) {
            setErr('Mật khẩu nhập lại không khớp');
            return;
          }
          onSave(oldPw, newPw);
        }}
      />
    </GlassModalShell>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 16, 0.72)',
    justifyContent: 'center',
    padding: 18,
  },
  dialogCard: {
    backgroundColor: 'rgba(12, 21, 43, 0.96)',
    maxHeight: '85%',
  },
  dialogBody: {
    padding: 18,
    gap: 10,
  },
  dialogTitle: {
    color: GlassPalette.TextPrimary,
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  fieldGroup: {
    gap: 5,
  },
  fieldLabel: {
    color: GlassPalette.TextSecondary,
    fontSize: 12,
    fontWeight: '500',
  },
  input: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: GlassPalette.TextPrimary,
    backgroundColor: 'rgba(255,255,255,0.06)',
    fontSize: 14,
  },
  inputMultiline: {
    minHeight: 74,
    textAlignVertical: 'top',
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  colorDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
  },
  colorDotSelected: {
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  chipSelected: {
    backgroundColor: 'rgba(56, 189, 248, 0.30)',
    borderColor: GlassPalette.AuroraCyan,
  },
  chipText: {
    color: '#FFFFFF',
    fontSize: 12,
  },
  errorText: {
    color: GlassPalette.DangerRed,
    fontSize: 12,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 8,
  },
  cancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },
  cancelText: {
    color: GlassPalette.TextSecondary,
    fontWeight: '600',
  },
  saveBtn: {
    backgroundColor: GlassPalette.AuroraCyan,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  saveText: {
    color: '#04121F',
    fontWeight: '700',
  },
});
