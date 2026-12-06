import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const root = process.cwd();

test('appConfig contains linked Google Sheets, Drive folder, Apps Script URL and min password 6', () => {
  const src = fs.readFileSync(path.join(root, 'src', 'config', 'appConfig.ts'), 'utf8');
  assert.match(src, /PRODUCTS_SHEET_ID:\s*'12VE_RqpWW25WoFgjU6Mnoa43ZhOy86SkBCEMXZM-hzU'/);
  assert.match(src, /USERS_SHEET_ID:\s*'1-W8NmWXNP3_8VrT29c4ubSZuHeqg21vOzBS8zT21IZs'/);
  assert.match(src, /AVATAR_FOLDER_ID:\s*'1kEv6xD_h2JuGNgH14SFlst9xK6Pgf4qv'/);
  assert.match(src, /https:\/\/script\.google\.com\/macros\/s\//);
  assert.match(src, /MIN_PASSWORD_LENGTH:\s*6/);
});

test('app.json defines iOS bundleIdentifier and photo library permission', () => {
  const appJson = JSON.parse(fs.readFileSync(path.join(root, 'app.json'), 'utf8'));
  assert.equal(appJson.expo.ios.bundleIdentifier, 'com.premiumshop.app');
  assert.ok(appJson.expo.ios.infoPlist.NSPhotoLibraryUsageDescription);
  assert.equal(appJson.expo.android.package, 'com.premiumshop.app');
});
