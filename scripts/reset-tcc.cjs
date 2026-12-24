/**
 * Reset macOS TCC (Transparency, Consent, and Control) privacy records for Natively.
 *
 * Why this is needed:
 * When testing local or ad-hoc builds, macOS binds Screen Recording and Microphone
 * permissions to an ephemeral cdhash (code directory hash) if an older build ran without
 * an explicit Designated Requirement. If the app is rebuilt or re-signed, macOS TCC sees
 * an entry in its database that doesn't match the new binary, leading to persistent
 * "permission denied" errors even though System Settings displays the toggle as enabled.
 *
 * Running this script resets the TCC database entries for both the packaged app bundle ID
 * (com.electron.meeting-notes) and dev Electron (com.github.Electron), allowing macOS to
 * register a clean, stable Designated Requirement.
 */

const { execFileSync } = require('child_process');

if (process.platform !== 'darwin') {
    console.log('[TCC Reset] Skipping: TCC reset is macOS-only.');
    process.exit(0);
}

const bundleIds = ['com.electron.meeting-notes', 'com.github.Electron'];
const services = ['ScreenCapture', 'Microphone'];

console.log('[TCC Reset] Resetting macOS Screen Recording and Microphone permissions for Natively...');

let anyReset = false;

for (const bundleId of bundleIds) {
    for (const service of services) {
        try {
            execFileSync('/usr/bin/tccutil', ['reset', service, bundleId], { stdio: ['pipe', 'pipe', 'pipe'] });
            console.log(`[TCC Reset] Reset ${service} for ${bundleId} ✅`);
            anyReset = true;
        } catch (err) {
            // tccutil exits 1 if no record existed to reset, which is fine
            const msg = (err.stderr || err.message || '').toString().trim();
            console.log(`[TCC Reset] Note for ${service} (${bundleId}): ${msg || 'Clean (no existing entry)'}`);
        }
    }
}

console.log('\n[TCC Reset] Done! Next time Natively launches, macOS will ask for permission cleanly.');
console.log('            Toggle both Microphone and Screen & System Audio Recording ON when prompted.');
