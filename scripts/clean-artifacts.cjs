const { rm } = require('node:fs/promises');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const targets = ['dist', 'dist-electron', 'native-module/target'];

async function main() {
  for (const target of targets) {
    const resolved = path.resolve(root, target);
    if (!resolved.startsWith(`${root}${path.sep}`)) {
      throw new Error(`Refusing to clean path outside project: ${resolved}`);
    }

    await rm(resolved, { recursive: true, force: true });
    console.log(`[clean:artifacts] Removed ${target}`);
  }
}

main().catch((error) => {
  console.error('[clean:artifacts] Cleanup failed:', error);
  process.exitCode = 1;
});
