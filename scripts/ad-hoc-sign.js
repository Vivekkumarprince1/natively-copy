const { execSync, execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// ─── Packed native-arch guard ───
// better-sqlite3 + keytar ship a SINGLE compiled binary each (no per-arch
// loader), so a build on an Apple-Silicon Mac can silently embed arm64 binaries
// in the x64 (`Natively.dmg`) pack — every Intel Mac then boots into main.ts's
// nativeArchGate "Architecture mismatch" dialog. scripts/rebuild-native-for-target.cjs
// (beforeBuild) rebuilds them for the correct target arch; THIS guard verifies
// the binaries actually inside the packed .app match the target arch and FAILS
// the build if they don't — closing the silent-ship hole. Runs for both the
// default (ad-hoc) and signed configs since both inherit this afterPack.
const ARCH_VERIFY_TARGETS = [
    path.join('better-sqlite3', 'build', 'Release', 'better_sqlite3.node'),
    path.join('keytar', 'build', 'Release', 'keytar.node'),
];

// ─── Per-arch package-family guard ───
// The guard above catches a binary built for the WRONG arch, but deliberately
// TOLERATES a missing file. That hole shipped v2.8.7's Intel DMG: families that
// resolve their binding by arch (`<name>-darwin-x64` / `-arm64`) come from npm
// optional deps, npm installs only the HOST arch, and electron-builder packs
// whatever is on disk — so the x64 pack contained ONLY
// @napi-rs/canvas-darwin-arm64. Nothing was mis-built, so nothing was flagged;
// every Intel user's PDF text extraction then failed at runtime with
// "DOMMatrix is not defined". A MISSING target-arch member of one of these
// families is fatal, because the pack cannot possibly work on that chip.
// scripts/ensure-*-mac-deps.js prevent it; this catches it if they regress.
const ARCH_FAMILY_TARGETS = [
    { family: '@napi-rs/canvas', pkg: (a) => `@napi-rs/canvas-darwin-${a}` },
    { family: 'sharp', pkg: (a) => `@img/sharp-darwin-${a}` },
    { family: 'sharp-libvips', pkg: (a) => `@img/sharp-libvips-darwin-${a}` },
    { family: 'sqlite-vec', pkg: (a) => `sqlite-vec-darwin-${a}` },
];

/**
 * Assert the packed app contains the TARGET arch's member of every per-arch
 * package family. A family absent from the pack entirely is skipped (the dep may
 * legitimately not ship); a family present for the OTHER arch but missing the
 * target's is fatal — that is precisely the v2.8.7 canvas shape.
 */
function verifyPackedArchFamilies(appPath, targetArchName) {
    if (targetArchName !== 'x64' && targetArchName !== 'arm64') return;
    const otherArch = targetArchName === 'x64' ? 'arm64' : 'x64';
    const unpackedModules = path.join(appPath, 'Contents', 'Resources', 'app.asar.unpacked', 'node_modules');
    const broken = [];
    for (const { family, pkg } of ARCH_FAMILY_TARGETS) {
        const wantDir = path.join(unpackedModules, ...pkg(targetArchName).split('/'));
        const otherDir = path.join(unpackedModules, ...pkg(otherArch).split('/'));
        const haveWant = fs.existsSync(path.join(wantDir, 'package.json'));
        const haveOther = fs.existsSync(path.join(otherDir, 'package.json'));
        if (haveWant) {
            console.log(`[Arch Guard] OK ${pkg(targetArchName)} present (target ${targetArchName})`);
        } else if (haveOther) {
            broken.push({ family, want: pkg(targetArchName), other: pkg(otherArch) });
        } else {
            console.warn(`[Arch Guard] ${family}: neither arch packed — skipping (dep may not ship here).`);
        }
    }
    if (broken.length > 0) {
        const lines = broken.map((b) => `  - ${b.want} MISSING, but ${b.other} IS packed`);
        throw new Error(
            `[Arch Guard] FATAL: the ${targetArchName} pack is missing per-arch native packages:\n` +
            lines.join('\n') +
            `\n\nThese resolve their binding by arch, so the ${targetArchName === 'x64' ? 'Intel' : 'Apple-Silicon'} ` +
            `build would fail at runtime when the feature is used (v2.8.7 shipped exactly this and broke ` +
            `PDF text extraction on every Intel Mac). Run the matching scripts/ensure-*-mac-deps.js before packing.`
        );
    }
}

/** electron-builder ArchType enum / string → Node arch string. */
function ebArchToName(arch) {
    if (arch === 1 || arch === 'x64' || arch === 'x86_64') return 'x64';
    if (arch === 3 || arch === 'arm64' || arch === 'aarch64') return 'arm64';
    return String(arch);
}

/** Mach-O arch of a .node via `file -b`, normalized to a Node arch string. */
function binaryArchOf(absPath) {
    const out = execFileSync('file', ['-b', absPath], { encoding: 'utf8' });
    if (/\barm64\b/.test(out)) return 'arm64';
    if (/\bx86_64\b/.test(out)) return 'x64';
    return `unknown (${out.trim()})`;
}

/**
 * Assert every guarded .node inside the packed .app matches the target arch.
 * Throws (failing the build) on any mismatch. Missing files are tolerated (a
 * dep layout change should not hard-fail here — the runtime gate still catches
 * a genuinely absent binary), but a WRONG arch is fatal.
 */
function verifyPackedNativeArch(appPath, targetArchName) {
    if (targetArchName !== 'x64' && targetArchName !== 'arm64') {
        console.warn(`[Arch Guard] Non-mac/unknown target arch "${targetArchName}" — skipping packed-arch verification.`);
        return;
    }
    const unpackedModules = path.join(appPath, 'Contents', 'Resources', 'app.asar.unpacked', 'node_modules');
    const mismatches = [];
    for (const rel of ARCH_VERIFY_TARGETS) {
        const abs = path.join(unpackedModules, rel);
        if (!fs.existsSync(abs)) {
            console.warn(`[Arch Guard] not present in pack (skipping): ${rel}`);
            continue;
        }
        const actual = binaryArchOf(abs);
        if (String(actual).startsWith('unknown')) {
            // FAIL OPEN on unclassifiable `file -b` output, matching the deliberate
            // policy in electron/lib/nativeArch.mjs:156-161. `file`'s phrasing varies
            // across macOS releases/locales; unknown output is NOT proof of a
            // wrong-arch binary. A build-time false-negative is still caught by the
            // runtime boot gate (main.ts nativeArchGate), whereas failing closed here
            // would block every release on a benign `file` wording change — the exact
            // fragility class behind the v2.8.1→v2.8.2 boot-dialog regression.
            console.warn(`[Arch Guard] could not classify ${rel} (${actual}); skipping arch check for this file`);
            continue;
        }
        if (actual === targetArchName) {
            console.log(`[Arch Guard] OK ${rel} → ${actual} (target ${targetArchName})`);
        } else {
            mismatches.push({ rel, actual, expected: targetArchName });
        }
    }
    if (mismatches.length > 0) {
        const lines = mismatches.map((m) => `  - ${m.rel}: packed ${m.actual}, target needs ${m.expected}`);
        throw new Error(
            `[Arch Guard] FATAL: packed native binaries do not match the ${targetArchName} target:\n` +
            lines.join('\n') +
            `\n\nThe ${targetArchName === 'x64' ? 'Intel (Natively.dmg)' : 'Apple-Silicon (Natively-arm64.dmg)'} build would crash on launch. ` +
            `Ensure scripts/rebuild-native-for-target.cjs (build.beforeBuild) is wired and ran for this arch.`
        );
    }
    console.log(`[Arch Guard] All packed native binaries match target arch ${targetArchName} ✅`);
}

// ─── Helper Disguise Configuration ───
// Display name used for helper processes in Activity Monitor
const DISGUISE_BASE = 'CoreServices';

const HELPER_SUFFIXES = ['', ' (GPU)', ' (Renderer)', ' (Plugin)'];

/**
 * Update the display names inside each helper's Info.plist so Activity Monitor
 * shows "CoreServices Helper" instead of "Natively Helper".
 *
 * IMPORTANT: We only modify CFBundleDisplayName and CFBundleName.
 * We do NOT rename the .app folders or the executable binaries — doing so
 * would break Electron's internal process spawning (Chromium hardcodes the
 * helper paths based on productName).
 */
function disguiseHelperPlists(appOutDir, appName) {
    const frameworksDir = path.join(appOutDir, `${appName}.app`, 'Contents', 'Frameworks');

    if (!fs.existsSync(frameworksDir)) {
        console.log('[Helper Disguise] Frameworks directory not found, skipping.');
        return;
    }

    for (const suffix of HELPER_SUFFIXES) {
        const helperName = `${appName} Helper${suffix}`;
        const disguisedName = `${DISGUISE_BASE} Helper${suffix}`;
        const helperAppPath = path.join(frameworksDir, `${helperName}.app`);
        const plistPath = path.join(helperAppPath, 'Contents', 'Info.plist');

        if (!fs.existsSync(plistPath)) {
            console.log(`[Helper Disguise] Skipping (not found): ${helperName}.app`);
            continue;
        }

        console.log(`[Helper Disguise] ${helperName} → display as "${disguisedName}"`);

        try {
            // Update CFBundleDisplayName (Activity Monitor display)
            execSync(`/usr/libexec/PlistBuddy -c "Set :CFBundleDisplayName '${disguisedName}'" "${plistPath}"`, { stdio: 'pipe' });
            // Update CFBundleName (Dock / menu bar fallback)
            execSync(`/usr/libexec/PlistBuddy -c "Set :CFBundleName '${disguisedName}'" "${plistPath}"`, { stdio: 'pipe' });
        } catch (err) {
            console.warn(`[Helper Disguise] PlistBuddy warning for ${helperName}:`, err.message);
        }
    }

    console.log('[Helper Disguise] All helper plists updated successfully.');
}

exports.default = async function (context) {
    // Only process on macOS
    if (process.platform !== 'darwin') {
        return;
    }

    const appOutDir = context.appOutDir;
    const appName = context.packager.appInfo.productFilename;
    const appPath = path.join(appOutDir, `${appName}.app`);

    // ── Step 0: Verify packed native binaries match the target arch ──
    // MUST run before signing and before any early return (signed path returns
    // early once it detects a Developer ID identity). A wrong-arch binary here
    // means the DMG for this arch would crash on launch — fail loudly now.
    const targetArchName = ebArchToName(context.arch);
    verifyPackedNativeArch(appPath, targetArchName);
    // Same stage, different failure shape: a per-arch package family whose
    // target-arch member was never installed (v2.8.7's Intel canvas gap).
    verifyPackedArchFamilies(appPath, targetArchName);

    // ── Step 1: Disguise helper display names (before signing) ──
    // This MUST run regardless of the signing path: it edits helper Info.plist
    // display names, and afterPack runs BEFORE electron-builder's own signing,
    // so a later Developer ID signature will cover these edits correctly.
    try {
        disguiseHelperPlists(appOutDir, appName);
    } catch (error) {
        console.error('[Helper Disguise] Failed to update helper plists:', error);
        // Non-fatal: continue to signing
    }

    // ── Production guard: never ad-hoc sign when a real Developer ID identity is configured ──
    // When CSC_LINK / CSC_NAME / NATIVELY_SIGN_IDENTITY is present, electron-builder performs
    // proper inside-out Developer ID signing with the entitlements + hardened runtime declared
    // in package.json, and electron-builder's built-in mac.notarize notarizes + staples.
    // Running `codesign --sign -` here would clobber that real signature with an ad-hoc one,
    // which can never be notarized — so we skip the ad-hoc step entirely in that case.
    const hasRealIdentity = !!(
        process.env.NATIVELY_PRODUCTION_SIGN === '1' || // set by electron-builder.signed.cjs
        process.env.CSC_LINK ||
        process.env.CSC_NAME ||
        process.env.NATIVELY_SIGN_IDENTITY
    );
    if (hasRealIdentity) {
        console.log(
            '[Ad-Hoc Signing] Developer ID identity detected (CSC_LINK/CSC_NAME/NATIVELY_SIGN_IDENTITY) — ' +
            'skipping ad-hoc signing. electron-builder will sign with Developer ID; afterSign will notarize.'
        );
        return;
    }

    // Optional: shape the ad-hoc build like a hardened-runtime build for local TCC testing.
    // Off by default because a hardened-runtime ad-hoc build has stricter launch requirements
    // that cannot be fully verified without a real signing identity. Set NATIVELY_ADHOC_HARDENED=1
    // to opt in when testing entitlement/permission behavior locally.
    const hardenedOpt = process.env.NATIVELY_ADHOC_HARDENED === '1' ? '--options runtime ' : '';

    // ── Step 2: Ad-hoc sign the application (DEV / local distribution only) ──
    // Local-Only Mode: Guarantee no update manifest exists in the bundle so electron-updater never checks remote feeds.
    const appUpdateYml = path.join(appPath, 'Contents', 'Resources', 'app-update.yml');
    if (fs.existsSync(appUpdateYml)) {
        console.log(`[Ad-Hoc Signing] Removing ${appUpdateYml} (local-only mode)...`);
        try { fs.unlinkSync(appUpdateYml); } catch {}
    }

    const entitlementsPath = path.join(context.packager.info.projectDir, 'build', 'entitlements.mac.plist');
    const inheritEntitlementsPath = path.join(context.packager.info.projectDir, 'build', 'entitlements.mac.inherit.plist');
    const appId = context.packager.appInfo.appId || 'com.electron.meeting-notes';

    console.log(`[Ad-Hoc Signing] Initiating inside-out signing for ${appPath} (appId=${appId})...`);
    signAppInsideOut(appPath, {
        appId,
        entitlementsPath,
        inheritEntitlementsPath,
        hardened: process.env.NATIVELY_ADHOC_HARDENED === '1',
    });
};

/**
 * Check if a file is a Mach-O binary (executable, dylib, bundle) by checking its magic bytes.
 */
function isMachOBinary(filePath) {
    try {
        const fd = fs.openSync(filePath, 'r');
        const buffer = Buffer.alloc(4);
        const bytesRead = fs.readSync(fd, buffer, 0, 4, 0);
        fs.closeSync(fd);
        if (bytesRead < 4) return false;
        const magicBE = buffer.readUInt32BE(0);
        const magicLE = buffer.readUInt32LE(0);
        return (
            magicBE === 0xfeedface || magicLE === 0xfeedface || // MH_MAGIC
            magicBE === 0xfeedfacf || magicLE === 0xfeedfacf || // MH_MAGIC_64
            magicBE === 0xcafebabe || magicLE === 0xcafebabe    // FAT_MAGIC
        );
    } catch {
        return false;
    }
}

/**
 * Recursively find all nested files and bundles inside an app bundle that need signing.
 * Returns an array of absolute paths.
 */
function findSigningTargets(dir) {
    if (!fs.existsSync(dir)) return [];
    const results = [];
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isSymbolicLink()) {
            continue;
        }
        if (entry.isDirectory()) {
            // Recurse into directories (including .app and .framework) to find deeper binaries
            results.push(...findSigningTargets(fullPath));
            // Add the bundle itself so it is signed after its children
            if (entry.name.endsWith('.app') || entry.name.endsWith('.framework')) {
                results.push(fullPath);
            }
        } else if (entry.isFile()) {
            if (
                entry.name.endsWith('.node') ||
                entry.name.endsWith('.dylib') ||
                entry.name.endsWith('.so') ||
                isMachOBinary(fullPath)
            ) {
                results.push(fullPath);
            }
        }
    }
    return results;
}

/**
 * Read CFBundleIdentifier from an Info.plist file using PlistBuddy.
 */
function getBundleIdFromPlist(plistPath, defaultId) {
    if (!fs.existsSync(plistPath)) return defaultId;
    try {
        const out = execFileSync('/usr/libexec/PlistBuddy', ['-c', 'Print :CFBundleIdentifier', plistPath], { encoding: 'utf8' }).trim();
        if (out) return out;
    } catch {
        // Fall back to defaultId
    }
    return defaultId;
}

/**
 * Sign an application bundle inside-out with stable Designated Requirements.
 *
 * CRITICAL TCC & macOS CODE SIGNING RULES:
 * 1. Codesign must proceed inside-out (deepest native binaries first, then frameworks,
 *    then helper apps, and finally the top-level .app bundle). Modifying or re-signing
 *    any nested item AFTER signing the outer bundle invalidates its CodeResources seal
 *    ("a sealed resource is missing or invalid"), causing macOS TCC to reject permissions.
 * 2. Ad-hoc signatures default to `designated => cdhash H"..."`. This binds permissions
 *    in TCC to the single binary's hash, which changes every build. Providing an explicit
 *    Designated Requirement `-r="designated => identifier \"<appId>\""` ensures macOS TCC
 *    binds permission grants to the bundle identifier across rebuilds.
 */
function signAppInsideOut(appPath, options = {}) {
    const {
        appId = 'com.electron.meeting-notes',
        entitlementsPath = '',
        inheritEntitlementsPath = '',
        hardened = false,
    } = options;

    const hardenedOpt = hardened ? '--options runtime ' : '';
    const contentsDir = path.join(appPath, 'Contents');

    if (!fs.existsSync(contentsDir)) {
        throw new Error(`[Ad-Hoc Signing] Cannot sign app: Contents directory not found at ${contentsDir}`);
    }

    // 1. Collect all nested targets (libraries, frameworks, helper apps)
    const targets = findSigningTargets(contentsDir);

    // Sort by depth descending (deepest paths first)
    targets.sort((a, b) => b.split(path.sep).length - a.split(path.sep).length);

    console.log(`[Ad-Hoc Signing] Found ${targets.length} nested targets to sign inside-out...`);

    // 2. Sign each target from inside out
    for (const target of targets) {
        if (target.endsWith('.app')) {
            const plistPath = path.join(target, 'Contents', 'Info.plist');
            const targetBase = path.basename(target, '.app');
            const helperSuffix = targetBase.replace(/^[^\s]+ Helper/, '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
            const fallbackId = helperSuffix ? `${appId}.helper.${helperSuffix}` : `${appId}.helper`;
            const helperId = getBundleIdFromPlist(plistPath, fallbackId);
            const entOpt = (inheritEntitlementsPath && fs.existsSync(inheritEntitlementsPath))
                ? `--entitlements "${inheritEntitlementsPath}" `
                : '';

            console.log(`[Ad-Hoc Signing] Signing helper bundle ${targetBase}.app (-i ${helperId})...`);
            execSync(
                `codesign --force ${hardenedOpt}${entOpt}-i "${helperId}" -r="designated => identifier \\"${helperId}\\"" --sign - "${target}"`,
                { stdio: 'inherit' }
            );
        } else if (target.endsWith('.framework')) {
            console.log(`[Ad-Hoc Signing] Signing framework ${path.basename(target)}...`);
            execSync(`codesign --force ${hardenedOpt}--sign - "${target}"`, { stdio: 'inherit' });
        } else {
            const entOpt = (inheritEntitlementsPath && fs.existsSync(inheritEntitlementsPath))
                ? `--entitlements "${inheritEntitlementsPath}" `
                : '';
            console.log(`[Ad-Hoc Signing] Signing native binary ${path.basename(target)}...`);
            execSync(`codesign --force ${hardenedOpt}${entOpt}--sign - "${target}"`, { stdio: 'inherit' });
        }
    }

    // 3. Sign the top-level main app bundle LAST
    console.log(`[Ad-Hoc Signing] Signing main app ${appPath} with stable Designated Requirement (-i ${appId})...`);
    const mainEntOpt = (entitlementsPath && fs.existsSync(entitlementsPath))
        ? `--entitlements "${entitlementsPath}" `
        : '';
    execSync(
        `codesign --force ${hardenedOpt}${mainEntOpt}-i "${appId}" -r="designated => identifier \\"${appId}\\"" --sign - "${appPath}"`,
        { stdio: 'inherit' }
    );

    // 4. Verify code signature
    console.log(`[Ad-Hoc Signing] Verifying app signature with codesign --verify --deep --strict...`);
    execFileSync('codesign', ['--verify', '--deep', '--strict', appPath], { stdio: 'inherit' });
    console.log(`[Ad-Hoc Signing] Application bundle signature verified successfully ✅`);
}

// Exported for scripts/__tests__ — electron-builder only ever calls the default
// hook above, so the extra properties are inert at build time.
module.exports.verifyPackedArchFamilies = verifyPackedArchFamilies;
module.exports.verifyPackedNativeArch = verifyPackedNativeArch;
module.exports.findSigningTargets = findSigningTargets;
module.exports.signAppInsideOut = signAppInsideOut;

