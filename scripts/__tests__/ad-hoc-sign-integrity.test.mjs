import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { findSigningTargets, signAppInsideOut } = require('../ad-hoc-sign.js');

test('findSigningTargets finds nested .node, .dylib, .framework, and .app bundles', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ad-hoc-targets-'));
  try {
    const nodeFile = path.join(tmp, 'test.node');
    const dylibFile = path.join(tmp, 'lib.dylib');
    const txtFile = path.join(tmp, 'readme.txt');
    const subDir = path.join(tmp, 'sub');
    const nestedNode = path.join(subDir, 'nested.node');
    const frameworkDir = path.join(tmp, 'Test.framework');
    const helperAppDir = path.join(tmp, 'Test Helper.app');

    fs.mkdirSync(subDir, { recursive: true });
    fs.mkdirSync(frameworkDir, { recursive: true });
    fs.mkdirSync(helperAppDir, { recursive: true });

    fs.writeFileSync(nodeFile, 'mock-node');
    fs.writeFileSync(dylibFile, 'mock-dylib');
    fs.writeFileSync(txtFile, 'mock-txt');
    fs.writeFileSync(nestedNode, 'mock-nested-node');

    const targets = findSigningTargets(tmp);

    assert.ok(targets.includes(nodeFile), 'should find root .node');
    assert.ok(targets.includes(dylibFile), 'should find root .dylib');
    assert.ok(targets.includes(nestedNode), 'should find nested .node');
    assert.ok(targets.includes(frameworkDir), 'should find .framework directory');
    assert.ok(targets.includes(helperAppDir), 'should find .app directory');
    assert.ok(!targets.includes(txtFile), 'should NOT include .txt file');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('signAppInsideOut signs mock app with stable DR and verifies with codesign --strict', () => {
  if (process.platform !== 'darwin') {
    return; // codesign is macOS-only
  }

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ad-hoc-sign-test-'));
  const appPath = path.join(tmp, 'MockApp.app');
  const macosDir = path.join(appPath, 'Contents', 'MacOS');
  const frameworksDir = path.join(appPath, 'Contents', 'Frameworks');
  const resourcesDir = path.join(appPath, 'Contents', 'Resources', 'app.asar.unpacked', 'native-module');
  const helperDir = path.join(frameworksDir, 'MockApp Helper.app', 'Contents', 'MacOS');

  fs.mkdirSync(macosDir, { recursive: true });
  fs.mkdirSync(resourcesDir, { recursive: true });
  fs.mkdirSync(helperDir, { recursive: true });

  // Copy a real valid Mach-O binary (/bin/echo) so codesign can sign it
  fs.copyFileSync('/bin/echo', path.join(macosDir, 'MockApp'));
  fs.copyFileSync('/bin/echo', path.join(resourcesDir, 'test.node'));
  fs.copyFileSync('/bin/echo', path.join(helperDir, 'MockApp Helper'));

  fs.writeFileSync(
    path.join(appPath, 'Contents', 'Info.plist'),
    `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>CFBundleExecutable</key>
    <string>MockApp</string>
    <key>CFBundleIdentifier</key>
    <string>com.electron.meeting-notes</string>
</dict>
</plist>`
  );

  fs.writeFileSync(
    path.join(frameworksDir, 'MockApp Helper.app', 'Contents', 'Info.plist'),
    `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>CFBundleExecutable</key>
    <string>MockApp Helper</string>
    <key>CFBundleIdentifier</key>
    <string>com.electron.meeting-notes.helper</string>
</dict>
</plist>`
  );

  try {
    signAppInsideOut(appPath, {
      appId: 'com.electron.meeting-notes',
    });

    // 1. Verify codesign check passes
    execFileSync('codesign', ['--verify', '--deep', '--strict', appPath], { stdio: 'pipe' });

    // 2. Check main app Designated Requirement
    const mainDr = execFileSync('codesign', ['-d', '-r-', appPath], { encoding: 'utf8' });
    assert.match(
      mainDr,
      /designated => identifier "com\.electron\.meeting-notes"/,
      'Main app must have stable Designated Requirement matching its appId',
    );
    assert.doesNotMatch(
      mainDr,
      /cdhash/,
      'Main app Designated Requirement must NOT be pinned to an ephemeral cdhash',
    );

    // 3. Check helper app Designated Requirement
    const helperDr = execFileSync(
      'codesign',
      ['-d', '-r-', path.join(frameworksDir, 'MockApp Helper.app')],
      { encoding: 'utf8' }
    );
    assert.match(
      helperDr,
      /designated => identifier "com\.electron\.meeting-notes\.helper"/,
      'Helper app must have stable Designated Requirement matching its helperId',
    );
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
