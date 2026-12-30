import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const manifest=read('android/app/src/main/AndroidManifest.xml');
const gradle=read('android/app/build.gradle');
test('native advertising measurement is not packaged',()=>{
  assert.doesNotMatch(gradle,/com\.facebook\.android/);
  assert.doesNotMatch(manifest,/com\.facebook\.sdk\./);
  assert.match(manifest,/android:name="com\.google\.android\.gms\.permission\.AD_ID"\s+tools:node="remove"/);
  assert.match(gradle,/com\.android\.billingclient:billing-ktx/);
  assert.match(gradle,/com\.google\.firebase:firebase-messaging-ktx/);
});
test('backup excludes WebView tokens and encrypted auth preferences across OS versions',()=>{
  assert.match(manifest,/android:fullBackupContent="@xml\/backup_rules"/);
  assert.match(manifest,/android:dataExtractionRules="@xml\/data_extraction_rules"/);
  const rules=read('android/app/src/main/res/xml/backup_rules.xml');
  const current=read('android/app/src/main/res/xml/data_extraction_rules.xml');
  for(const xml of [rules, current.match(/<cloud-backup>[\s\S]*?<\/cloud-backup>/)?.[0],current.match(/<device-transfer>[\s\S]*?<\/device-transfer>/)?.[0]]){
    assert.ok(xml);assert.match(xml,/<exclude domain="root" path="app_webview"\s*\/>/);assert.match(xml,/<exclude domain="sharedpref" path="bineural_auth_v2\.xml"\s*\/>/);
  }
});
