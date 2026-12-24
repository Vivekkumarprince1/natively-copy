import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '../../..');

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

describe('Selected AI Provider Priority & Gemini Flash-Lite Fallback', () => {
  const llmHelperSrc = read('electron/LLMHelper.ts');

  test('isGeminiModel recognizes gemini shortcodes and full model IDs', () => {
    assert.match(
      llmHelperSrc,
      /modelId === 'gemini' \|\| modelId === 'gemini-pro' \|\| modelId\.startsWith\("gemini-"\)/,
      'isGeminiModel must recognize short codes and gemini- prefixes'
    );
  });

  test('streamVisionWithFallback includes gemini_selected and places user selected model in front', () => {
    assert.match(
      llmHelperSrc,
      /id:\s*'gemini_selected'/,
      'Must create a dedicated gemini_selected entry when user selects a Gemini model'
    );

    assert.match(
      llmHelperSrc,
      /else if \(this\.isGeminiModel\(this\.currentModelId\)\)\s*\{[\s\S]*?gemini_selected/,
      'front array must include gemini_selected when Gemini is selected'
    );
  });

  test('streamVisionWithFallback places Gemini Flash-Lite as immediate fallback after front', () => {
    assert.match(
      llmHelperSrc,
      /const fallbackGeminiLite = cloud\.find\(p => p\.id === 'gemini_flash_lite' && !front\.includes\(p\)\);/,
      'fallbackGeminiLite must find gemini_flash_lite when not already in front'
    );
    assert.match(
      llmHelperSrc,
      /ordered = \[\s*\.\.\.front,\s*\.\.\.midFallback,/,
      'ordered array must place front first and midFallback (Gemini Flash-Lite) immediately next'
    );
  });

  test('generateWithVisionFallback sets selected provider family first then Gemini Flash', () => {
    assert.match(
      llmHelperSrc,
      /const VISION_PRIORITY: ModelFamily\[\] = \[\s*\.\.\.\(selectedFamily \? \[selectedFamily\] : \[\]\),\s*ModelFamily\.GEMINI_FLASH,/,
      'generateWithVisionFallback must place selectedFamily first then GEMINI_FLASH'
    );
  });

  test('streamGeminiTextCascade places selected Gemini model first then Gemini Flash-Lite', () => {
    assert.match(
      llmHelperSrc,
      /if \(this\.isGeminiModel\(this\.currentModelId\)\)\s*\{[\s\S]*?id:\s*'gemini_selected'/,
      'streamGeminiTextCascade must place selected model as primary rung'
    );
    assert.match(
      llmHelperSrc,
      /providers\.push\(ladder\[0\]\);/,
      'streamGeminiTextCascade must fall back to Gemini Flash-Lite (ladder[0])'
    );
  });
});
