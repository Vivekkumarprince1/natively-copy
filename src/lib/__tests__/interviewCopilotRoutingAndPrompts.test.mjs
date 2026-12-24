import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '../../..');

test('RAG prompts: OPEN_QUESTION_RAG_SYSTEM_PROMPT exists and commands answering technical/interview questions directly without refusal', () => {
  const promptsPath = path.join(projectRoot, 'electron/rag/prompts.ts');
  const promptsContent = fs.readFileSync(promptsPath, 'utf8');

  assert.ok(promptsContent.includes('OPEN_QUESTION_RAG_SYSTEM_PROMPT'), 'OPEN_QUESTION_RAG_SYSTEM_PROMPT must be exported');
  assert.ok(promptsContent.includes('NEVER refuse to answer by saying "The meeting didn\'t discuss this"'), 'Must forbid refusing to answer');
  assert.ok(promptsContent.includes('ALWAYS provide a full, substantive, and accurate answer'), 'Must command answering directly');
  assert.ok(!promptsContent.includes('"That wasn\'t discussed as far as I can tell"'), 'Old refusal string must be removed');
});

test('RAG prompts: buildRAGPrompt uses OPEN_QUESTION_RAG_SYSTEM_PROMPT for open_question in meeting scope', () => {
  const promptsPath = path.join(projectRoot, 'electron/rag/prompts.ts');
  const promptsContent = fs.readFileSync(promptsPath, 'utf8');

  assert.match(promptsContent, /intent === 'open_question'[\s\S]{0,40}OPEN_QUESTION_RAG_SYSTEM_PROMPT/, 'buildRAGPrompt must select OPEN_QUESTION_RAG_SYSTEM_PROMPT for open_question');
});

test('RAGRetriever: detectIntent includes meeting recall patterns in summary', () => {
  const retrieverPath = path.join(projectRoot, 'electron/rag/RAGRetriever.ts');
  const retrieverContent = fs.readFileSync(retrieverPath, 'utf8');

  assert.ok(retrieverContent.includes('what did we (?:talk|discuss)'), 'Must detect what did we discuss/talk as meeting recall');
  assert.ok(retrieverContent.includes('in this meeting|in the meeting|during (?:the|our) call'), 'Must detect in this meeting as meeting recall');
});

test('RAGManager: detectIntent is exposed as a method', () => {
  const managerPath = path.join(projectRoot, 'electron/rag/RAGManager.ts');
  const managerContent = fs.readFileSync(managerPath, 'utf8');

  assert.match(managerContent, /detectIntent\(query:\s*string\):\s*QueryIntent/, 'RAGManager must expose detectIntent method');
});

test('ipcHandlers: rag:query-live falls back to primary chat stream for open_question', () => {
  const ipcPath = path.join(projectRoot, 'electron/ipcHandlers.ts');
  const ipcContent = fs.readFileSync(ipcPath, 'utf8');

  assert.match(ipcContent, /intent === 'open_question'[\s\S]{0,120}falling back to primary chat stream[\s\S]{0,80}return \{\s*fallback:\s*true\s*\}/, 'rag:query-live must fall back to primary chat pipeline for open questions');
});

test('NativelyInterface: handleSend and handleAnswerNow capture and include browser DOM context', () => {
  const uiPath = path.join(projectRoot, 'src/components/NativelyInterface.tsx');
  const uiContent = fs.readFileSync(uiPath, 'utf8');

  assert.ok(uiContent.includes('[Active Browser Page Content]:'), 'UI must format and inject browser page content into chat context');
  const domInSend = uiContent.indexOf('fullContextForSubmit');
  assert.ok(domInSend > 0, 'fullContextForSubmit must exist in handleSend');
  const domInAnswer = uiContent.indexOf('fullContextForAnswerNow');
  assert.ok(domInAnswer > 0, 'fullContextForAnswerNow must exist in handleAnswerNow');
});
