# Hướng dẫn chạy & xuất bản iOS cho Premium Account Store (Expo / React Native)

Dự án này dùng chung **2 file Google Sheet**, **thư mục Google Drive lưu avatar**, và **URL Google Apps Script** với bản Android.

## Cách 1: Chạy thử trực tiếp trên iPhone ngay từ Windows (không cần Mac, không cần Apple Developer)
1. Cài ứng dụng **Expo Go** từ App Store trên iPhone.
2. Mở terminal trong thư mục `PremiumAccountShopExpo` và chạy:
   ```bash
   npx expo start --tunnel
   ```
3. Mở Camera trên iPhone quét mã QR hiện ra trên màn hình -> app chạy trực tiếp trên iPhone.

## Cách 2: Xuất file `.ipa` cho iOS qua EAS Build (trên đám mây macOS của Expo)
1. Tạo tài khoản miễn phí tại [expo.dev](https://expo.dev) và đăng nhập:
   ```bash
   npx eas-cli login
   ```
2. Xuất bản iOS chính thức (yêu cầu tài khoản Apple Developer để ký `.ipa` cài máy thật / TestFlight / App Store):
   ```bash
   npx eas-cli build --platform ios --profile preview
   ```
   *(Hoặc `--profile production` để đẩy lên App Store / TestFlight.)*
3. Nếu muốn build bản chạy trên iOS Simulator (không cần Apple Developer):
   ```bash
   npx eas-cli build --platform ios --profile ios-simulator
   ```

## Cách 3: Tự xuất file `.ipa` (unsigned) miễn phí bằng GitHub Actions macOS
File workflow đã được tạo sẵn tại `.github/workflows/build-ios.yml`:
1. Đẩy thư mục `PremiumAccountShopExpo` lên GitHub repository của bạn.
2. Vào tab **Actions** -> chạy workflow **Build iOS IPA (Unsigned)**.
3. Tải file `PremiumAccountStore-unsigned.ipa` trong mục Artifacts (dùng để sideload qua AltStore / Sideloadly / hoặc ký lại bằng chứng chỉ Apple).
