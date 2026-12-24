// Mobile client served by PhoneMirrorService.
// Inlined here so it travels with the asar bundle without extra build steps.
// Edit the template below; whitespace is preserved as written.

export const PHONE_MIRROR_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />
    <meta name="theme-color" content="#05070a" />
    <meta name="referrer" content="no-referrer" />
    <title>Natively Mirror</title>
    <style>
      :root {
        color-scheme: dark;
        --bg: #05070a;
        --panel: #0c1117;
        --panel-2: #111821;
        --line: rgba(120, 200, 255, 0.18);
        --line-soft: rgba(255, 255, 255, 0.08);
        --text: #f1f6fb;
        --muted: #8896a4;
        --accent: #6cf0d6;
        --accent-2: #55a6ff;
        --danger: #ff5d6c;
        --input-h: 44px;
        --actions-h: 36px;
        --bar-h: 125px;
      }
      * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
      html, body {
        width: 100%; height: 100%;
        margin: 0; padding: 0;
        overflow: hidden; position: fixed;
      }
      body {
        background:
          radial-gradient(1200px 600px at 18% -10%, rgba(85,166,255,0.12), transparent 70%),
          radial-gradient(900px 600px at 110% 110%, rgba(108,240,214,0.08), transparent 70%),
          linear-gradient(180deg, #05070a 0%, #070a0f 100%);
        color: var(--text);
        font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        -webkit-font-smoothing: antialiased;
      }
      button { border: 0; color: inherit; font: inherit; cursor: pointer; }
      
      .app {
        display: flex;
        flex-direction: column;
        height: 100dvh;
        max-height: 100dvh;
        width: 100%;
        overflow: hidden;
        padding: env(safe-area-inset-top) 12px env(safe-area-inset-bottom);
      }

      /* ── Top bar ─────────────────────────────── */
      .topbar {
        flex-shrink: 0;
        z-index: 20;
        display: flex; align-items: center; justify-content: space-between; gap: 10px;
        padding: 12px 4px 10px;
        border-bottom: 1px solid rgba(255,255,255,0.06);
        background: rgba(5,7,10,0.85);
        backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px);
      }
      .title-group {
        display: flex; flex-direction: column; min-width: 0;
      }
      h1 { margin: 0; font-size: 16px; line-height: 1.1; font-weight: 700; letter-spacing: -0.01em; }
      .subtitle { margin-top: 3px; color: var(--muted); font-size: 11px; font-variant-numeric: tabular-nums; }
      
      .topbar-actions {
        display: flex; align-items: center; gap: 8px; shrink: 0;
      }
      
      /* Model selector button */
      .model-btn {
        display: inline-flex; align-items: center; gap: 5px;
        height: 28px; padding: 0 10px;
        border-radius: 999px;
        border: 1px solid rgba(108,240,214,0.3);
        background: rgba(108,240,214,0.08);
        color: var(--accent);
        font-size: 11.5px; font-weight: 600;
        transition: all 150ms ease;
      }
      .model-btn:active { transform: scale(0.96); background: rgba(108,240,214,0.15); }
      .model-btn svg { width: 12px; height: 12px; }

      .status {
        display: inline-flex; align-items: center; gap: 6px;
        height: 28px; padding: 0 9px;
        border: 1px solid var(--line-soft); border-radius: 999px;
        background: rgba(11,15,21,0.85); color: var(--muted); font-size: 11px;
      }
      .dot { width: 7px; height: 7px; border-radius: 999px; background: var(--danger); }
      .status.connected { color: var(--text); border-color: rgba(108,240,214,0.2); }
      .status.connected .dot { background: var(--accent); animation: pulse 1.8s ease-in-out infinite; }

      /* ── Feed (Scrollable) ───────────────────── */
      .feed {
        flex: 1 1 0%;
        min-height: 0;
        overflow-y: auto;
        overflow-x: hidden;
        -webkit-overflow-scrolling: touch;
        touch-action: pan-y;
        overscroll-behavior-y: contain;
        padding: 12px 4px calc(var(--bar-h) + 20px);
        display: flex; flex-direction: column; gap: 12px;
      }
      
      .empty {
        display: grid; place-items: center; margin: auto;
        color: var(--muted); text-align: center; font-size: 13.5px; line-height: 1.6; padding: 24px 16px;
      }

      /* ── Cards ───────────────────────────────── */
      .card {
        position: relative; padding: 14px;
        border: 1px solid var(--line-soft); border-radius: 12px;
        background: linear-gradient(180deg, rgba(17,24,33,0.92), rgba(11,16,22,0.96)), var(--panel);
        box-shadow: inset 0 1px 0 rgba(255,255,255,0.04);
        animation: rise 200ms cubic-bezier(0.16,1,0.3,1) both;
      }
      .card.live { border-color: var(--line); box-shadow: 0 0 0 1px rgba(108,240,214,0.12); }
      .card.user {
        background: linear-gradient(180deg, rgba(20,28,40,0.92), rgba(15,21,30,0.96));
        border-color: rgba(85,166,255,0.2);
      }
      .card.interviewer {
        background: linear-gradient(180deg, rgba(34,25,14,0.94), rgba(24,18,10,0.98));
        border-color: rgba(251,191,36,0.35);
        box-shadow: 0 2px 12px rgba(251,191,36,0.06);
      }
      .card.speech-live {
        border-color: rgba(251,191,36,0.55);
        background: linear-gradient(180deg, rgba(42,30,14,0.96), rgba(26,18,8,0.98));
        box-shadow: 0 0 16px rgba(251,191,36,0.18);
        animation: speechGlow 1.5s infinite alternate ease-in-out;
      }
      .card.speech-live.user {
        border-color: rgba(85,166,255,0.55);
        background: linear-gradient(180deg, rgba(16,26,42,0.96), rgba(10,18,30,0.98));
        box-shadow: 0 0 16px rgba(85,166,255,0.18);
        animation: none;
      }
      @keyframes speechGlow {
        0% { border-color: rgba(251,191,36,0.35); box-shadow: 0 0 10px rgba(251,191,36,0.1); }
        100% { border-color: rgba(251,191,36,0.75); box-shadow: 0 0 20px rgba(251,191,36,0.25); }
      }
      .pip.pulse {
        animation: pulsePip 0.9s infinite alternate ease-in-out;
      }
      @keyframes pulsePip {
        0% { transform: scale(0.8); opacity: 0.6; }
        100% { transform: scale(1.35); opacity: 1; filter: drop-shadow(0 0 6px #fbbf24); }
      }
      .speech-cursor {
        display: inline-block;
        margin-left: 4px;
        color: #fbbf24;
        font-size: 11px;
        animation: blink 0.75s infinite;
        vertical-align: baseline;
      }
      .card.speech-live.user .speech-cursor {
        color: var(--accent-2);
      }
      .badge.speech-badge {
        display: inline-block;
        background: rgba(251,191,36,0.18);
        color: #fbbf24;
        border-color: rgba(251,191,36,0.45);
      }
      .card.screenshot-card {
        background: rgba(8,12,18,0.95);
        border-color: rgba(85,166,255,0.18);
        padding: 10px 14px;
      }
      .meta {
        display: flex; align-items: center; justify-content: space-between; gap: 10px;
        margin-bottom: 8px; color: var(--muted); font-size: 11px;
        font-variant-numeric: tabular-nums; text-transform: uppercase; letter-spacing: 0.5px;
      }
      .role { display: inline-flex; align-items: center; gap: 6px; }
      .role .pip { width: 6px; height: 6px; border-radius: 999px; background: var(--accent); }
      .role.user .pip { background: var(--accent-2); }
      .role.interviewer .pip { background: #fbbf24; }
      .label-tag {
        padding: 2px 7px;
        border: 1px solid rgba(108,240,214,0.25); border-radius: 999px;
        color: var(--accent); font-size: 9.5px; font-weight: 700; letter-spacing: 0.5px;
        text-transform: uppercase;
      }
      .label-tag.interviewer {
        color: #fbbf24;
        border-color: rgba(251,191,36,0.4);
        background: rgba(251,191,36,0.08);
      }
      .badge {
        display: none; padding: 2px 6px;
        border: 1px solid rgba(108,240,214,0.35); border-radius: 999px;
        color: var(--accent); font-size: 9.5px; font-weight: 700;
      }
      .card.live .badge { display: inline-block; }
      .content { font-size: 15px; line-height: 1.6; overflow-wrap: anywhere; word-break: break-word; }
      .content > :first-child { margin-top: 0; }
      .content > :last-child { margin-bottom: 0; }
      .content p { margin: 0 0 10px; }
      .content strong { font-weight: 700; color: #ffffff; }
      .content em { font-style: italic; color: rgba(255,255,255,0.92); }
      .content h1, .content h2, .content h3 {
        margin: 12px 0 6px; line-height: 1.25; letter-spacing: -0.01em;
        color: #ffffff; font-weight: 700;
      }
      .content h1 { font-size: 18px; }
      .content h2 { font-size: 16px; }
      .content h3 { font-size: 14.5px; }
      .content ul, .content ol { margin: 6px 0 10px; padding-left: 20px; }
      .content li { margin: 3px 0; }
      .content blockquote {
        margin: 8px 0; padding: 4px 12px;
        border-left: 2px solid rgba(108,240,214,0.4);
        color: rgba(255,255,255,0.85); font-style: italic;
      }
      .content code.inline {
        padding: 1px 5px; border-radius: 4px;
        background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.06);
        color: #d6e6ff; font: 0.9em ui-monospace, "SF Mono", Menlo, monospace;
      }
      .content .codeblock {
        margin: 10px 0 12px; border-radius: 10px; overflow: hidden;
        background: rgba(0,0,0,0.5); border: 1px solid rgba(255,255,255,0.09);
      }
      .content .codeblock-head {
        display: flex; align-items: center; justify-content: space-between;
        padding: 6px 12px;
        background: rgba(255,255,255,0.04);
        border-bottom: 1px solid rgba(255,255,255,0.06);
        color: rgba(255,255,255,0.6); font-size: 11px;
        text-transform: uppercase; letter-spacing: 0.08em;
      }
      .content .codeblock-actions {
        display: inline-flex; align-items: center; gap: 6px;
      }
      .content .codeblock-copy, .content .codeblock-autotype {
        background: transparent; color: rgba(255,255,255,0.6);
        font-size: 11px; padding: 2px 8px; border-radius: 999px;
        border: 1px solid rgba(255,255,255,0.1); cursor: pointer;
        transition: all 0.15s ease;
      }
      .content .codeblock-autotype {
        color: #6cf0d6; border-color: rgba(108,240,214,0.3);
      }
      .content .codeblock-autotype:active { transform: scale(0.96); }
      .content .codeblock-autotype.typing {
        color: #fbbf24; border-color: rgba(251,191,36,0.5); background: rgba(251,191,36,0.12);
      }
      .content .codeblock-copy.copied { color: var(--accent); border-color: rgba(108,240,214,0.4); }
      .content .codeblock pre {
        margin: 0; padding: 12px; overflow-x: auto;
        font: 12px/1.5 ui-monospace, "SF Mono", Menlo, monospace;
        color: #e6edf3;
      }
      .content hr {
        border: 0; height: 1px;
        background: linear-gradient(90deg, transparent, rgba(255,255,255,0.15), transparent);
        margin: 12px 0;
      }
      .content .caret {
        display: inline-block; width: 6px; height: 1em; vertical-align: -2px; margin-left: 2px;
        background: var(--accent); border-radius: 2px;
        animation: blink 1s steps(2, end) infinite;
      }

      /* Syntax tokens */
      .content pre .hl-c    { color: #6b7d99; font-style: italic; }
      .content pre .hl-s    { color: #a3e9b6; }
      .content pre .hl-k    { color: #c8a8ff; }
      .content pre .hl-n    { color: #ffd58a; }
      .content pre .hl-f    { color: #7ec8ff; }
      .content pre .hl-t    { color: #ff9bb6; }
      .content pre .hl-a    { color: #6cf0d6; }
      .content pre .hl-v    { color: #ffb482; font-style: italic; }
      .content pre .hl-o    { color: #c0d0e0; }

      /* ── Jump to Bottom FAB ────────────────── */
      .jump-bottom-btn {
        position: fixed;
        left: 50%;
        transform: translateX(-50%) translateY(20px);
        bottom: calc(var(--bar-h) + 16px + env(safe-area-inset-bottom));
        z-index: 15;
        height: 32px; padding: 0 14px;
        border-radius: 999px;
        border: 1px solid rgba(108,240,214,0.35);
        background: rgba(8,12,17,0.92);
        color: var(--accent);
        font-size: 12px; font-weight: 600;
        backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);
        box-shadow: 0 8px 24px rgba(0,0,0,0.6);
        display: flex; align-items: center; gap: 6px;
        opacity: 0; pointer-events: none;
        transition: opacity 180ms ease, transform 180ms ease;
      }
      .jump-bottom-btn.show {
        opacity: 1; pointer-events: auto;
        transform: translateX(-50%) translateY(0);
      }
      .jump-bottom-btn:active { transform: translateX(-50%) scale(0.96); }

      /* ── Bottom Fixed Panel ────────────────── */
      .bottom-panel {
        position: fixed; left: 12px; right: 12px;
        bottom: calc(6px + env(safe-area-inset-bottom));
        z-index: 25;
        display: flex; flex-direction: column; gap: 7px;
        padding: 8px;
        border: 1px solid var(--line-soft); border-radius: 16px;
        background: rgba(8,12,17,0.92);
        backdrop-filter: blur(24px); -webkit-backdrop-filter: blur(24px);
        box-shadow: 0 16px 42px rgba(0,0,0,0.55);
      }
      
      .icon-toolbar {
        display: flex;
        align-items: center;
        flex-wrap: nowrap;
        gap: 6px;
        overflow-x: auto;
        overflow-y: hidden;
        padding-bottom: 2px;
        -webkit-overflow-scrolling: touch;
        touch-action: pan-x;
        scrollbar-width: none;
        -ms-overflow-style: none;
      }
      .icon-toolbar::-webkit-scrollbar { display: none; }

      .ico-btn {
        flex: 0 0 34px;
        width: 34px;
        height: 34px;
        border-radius: 9px;
        border: 1px solid var(--line-soft);
        background: rgba(255, 255, 255, 0.05);
        color: var(--muted);
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        user-select: none;
        -webkit-user-select: none;
        touch-action: pan-x;
        transition: all 130ms ease;
      }
      .ico-btn:active { transform: scale(0.92); }
      .ico-btn.active {
        color: #00261d;
        background: var(--accent);
        border-color: var(--accent);
        box-shadow: 0 0 12px rgba(108, 240, 214, 0.45);
      }
      .ico-btn#fastModeBtn.active {
        color: #1c1500;
        background: #f59e0b;
        border-color: #f59e0b;
        box-shadow: 0 0 12px rgba(245, 158, 11, 0.5);
      }
      .ico-btn#autoAnswerBtn.active {
        color: #1a0526;
        background: #c084fc;
        border-color: #c084fc;
        box-shadow: 0 0 12px rgba(192, 132, 252, 0.5);
      }
      .ico-btn#interviewModeBtn.active {
        color: #012414;
        background: #34d399;
        border-color: #34d399;
        box-shadow: 0 0 12px rgba(52, 211, 153, 0.5);
      }
      .ico-btn#visibilityBtn.active {
        color: #ffffff;
        background: #ef4444;
        border-color: #ef4444;
        box-shadow: 0 0 12px rgba(239, 68, 68, 0.5);
      }
      .ico-btn.working {
        color: var(--accent);
        border-color: rgba(108, 240, 214, 0.5);
        background: rgba(108, 240, 214, 0.15);
      }
      .ico-btn.screenshot-btn {
        color: var(--accent-2);
        border-color: rgba(85, 166, 255, 0.35);
        background: rgba(85, 166, 255, 0.08);
      }
      .ico-btn.camera-upload-btn {
        color: var(--accent);
        border-color: rgba(108, 240, 214, 0.35);
        background: rgba(108, 240, 214, 0.08);
      }
      .ico-svg {
        width: 15px;
        height: 15px;
        flex-shrink: 0;
        stroke: currentColor;
        display: block;
      }
      .toolbar-divider {
        flex: 0 0 1px;
        width: 1px;
        height: 18px;
        background: var(--line-soft);
        margin: 0 3px;
      }

      .input-row {
        display: flex; gap: 7px; align-items: center;
      }
      .chat-input {
        flex: 1; min-width: 0; height: 38px; padding: 0 12px;
        background: rgba(255,255,255,0.06); border: 1px solid var(--line-soft);
        border-radius: 9px; color: var(--text); font: inherit; font-size: 14px;
        outline: none;
      }
      .chat-input::placeholder { color: var(--muted); }
      .chat-input:focus { border-color: rgba(108,240,214,0.45); }
      .send-btn {
        flex: 0 0 38px; height: 38px; border-radius: 9px;
        background: linear-gradient(180deg, var(--accent), #4dd9bd); color: #00261d;
        font-size: 18px; font-weight: 700;
        display: flex; align-items: center; justify-content: center;
      }
      .send-btn:active { transform: scale(0.94); }
      .send-btn:disabled { opacity: 0.4; pointer-events: none; }

      .scroll-hud {
        position: fixed;
        right: 12px;
        bottom: 105px;
        z-index: 45;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
        padding: 5px 4px;
        background: rgba(10, 16, 23, 0.88);
        border: 1px solid var(--line-soft);
        border-radius: 20px;
        backdrop-filter: blur(20px);
        -webkit-backdrop-filter: blur(20px);
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.5);
        user-select: none;
        -webkit-user-select: none;
        touch-action: manipulation;
      }
      .hud-btn {
        width: 38px;
        height: 38px;
        border-radius: 50%;
        border: 1px solid var(--line-soft);
        background: rgba(255, 255, 255, 0.05);
        color: var(--text);
        font-size: 13px;
        font-weight: 700;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        transition: all 120ms ease;
      }
      .hud-btn:active, .hud-btn.pressed {
        background: var(--accent);
        color: #00261d;
        border-color: var(--accent);
        transform: scale(0.92);
        box-shadow: 0 0 14px rgba(108, 240, 214, 0.45);
      }
      .hud-tag {
        font-size: 8px;
        font-weight: 800;
        letter-spacing: 0.5px;
        color: var(--muted);
        text-transform: uppercase;
        margin: 1px 0;
      }

      .util-row {
        display: grid; grid-template-columns: 1fr 1fr 1fr 1fr; gap: 6px;
      }
      .util-btn {
        height: 32px; border-radius: 7px;
        background: var(--panel-2); color: var(--text);
        font-size: 11px; font-weight: 600;
        cursor: pointer;
        transition: all 120ms ease;
      }
      .util-btn:active { transform: scale(0.97); }

      /* ── Model Selector Drawer ─────────────── */
      .drawer-backdrop {
        position: fixed; inset: 0; z-index: 50;
        background: rgba(0,0,0,0.65);
        backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
        opacity: 0; pointer-events: none;
        transition: opacity 200ms ease;
      }
      .drawer-backdrop.open { opacity: 1; pointer-events: auto; }
      
      .drawer {
        position: fixed; left: 0; right: 0; bottom: 0; z-index: 51;
        max-height: 80dvh;
        background: #0d1219;
        border-top: 1px solid rgba(255,255,255,0.12);
        border-radius: 20px 20px 0 0;
        padding: 16px 16px calc(24px + env(safe-area-inset-bottom));
        display: flex; flex-direction: column; gap: 12px;
        transform: translateY(100%);
        transition: transform 260ms cubic-bezier(0.16, 1, 0.3, 1);
        box-shadow: 0 -10px 40px rgba(0,0,0,0.8);
      }
      .drawer.open { transform: translateY(0); }
      
      .drawer-handle {
        width: 36px; height: 4px; border-radius: 2px;
        background: rgba(255,255,255,0.25);
        margin: 0 auto 4px;
      }
      .drawer-header {
        display: flex; align-items: center; justify-content: space-between;
      }
      .drawer-title { font-size: 16px; font-weight: 700; color: #fff; }
      .drawer-close {
        width: 28px; height: 28px; border-radius: 999px;
        background: rgba(255,255,255,0.08); color: var(--muted);
        display: grid; place-items: center; font-size: 14px;
      }
      
      .model-list {
        display: flex; flex-direction: column; gap: 8px;
        overflow-y: auto; max-height: 55dvh;
        -webkit-overflow-scrolling: touch;
      }
      .model-item {
        display: flex; align-items: center; justify-content: space-between;
        padding: 12px 14px; border-radius: 12px;
        background: rgba(255,255,255,0.04);
        border: 1px solid rgba(255,255,255,0.06);
        text-align: left; transition: all 140ms ease;
      }
      .model-item:active { transform: scale(0.98); background: rgba(255,255,255,0.08); }
      .model-item.active {
        background: rgba(108,240,214,0.1);
        border-color: rgba(108,240,214,0.4);
      }
      .model-item-title { font-size: 13.5px; font-weight: 600; color: #fff; }
      .model-item-desc { font-size: 11.5px; color: var(--muted); margin-top: 2px; }
      .model-check {
        width: 18px; height: 18px; border-radius: 999px;
        background: var(--accent); color: #00261d;
        display: grid; place-items: center; font-size: 11px; font-weight: 800;
        opacity: 0;
      }
      .model-item.active .model-check { opacity: 1; }

      /* ── Toast ─────────────────────────────── */
      .toast {
        position: fixed; left: 50%; top: calc(env(safe-area-inset-top) + 65px);
        transform: translateX(-50%);
        padding: 8px 14px; border-radius: 999px;
        background: rgba(8,12,17,0.95); color: var(--text);
        border: 1px solid rgba(108,240,214,0.3);
        font-size: 12.5px; font-weight: 500;
        opacity: 0; pointer-events: none;
        transition: opacity 160ms ease; z-index: 60;
        box-shadow: 0 6px 20px rgba(0,0,0,0.5);
      }
      .toast.show { opacity: 1; }

      @keyframes pulse {
        0%,100% { box-shadow: 0 0 0 0 rgba(108,240,214,0.36); }
        50% { box-shadow: 0 0 0 6px rgba(108,240,214,0); }
      }
      @keyframes rise { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
      @keyframes blink { 50% { opacity: 0; } }
    </style>
  </head>
  <body>
    <main class="app">
      <header class="topbar">
        <div class="title-group">
          <h1>Natively Mirror</h1>
          <div class="subtitle" id="subtitle">Connecting…</div>
        </div>
        <div class="topbar-actions">
          <button class="model-btn" id="modelBtn" type="button" title="Select AI Model">
            <span id="modelBtnText">Model</span>
            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>
          </button>
          <div class="status" id="status">
            <span class="dot" aria-hidden="true"></span>
            <span id="statusText">Offline</span>
          </div>
        </div>
      </header>

      <section class="feed" id="feed" aria-live="polite">
        <div class="empty" id="empty">
          Waiting for live meeting transcript & answers from desktop.<br/>
          <span style="font-size:12px;opacity:0.6;margin-top:6px;display:block;">Tap actions below or ask a question.</span>
        </div>
      </section>

      <!-- Floating Jump to Bottom Button -->
      <button class="jump-bottom-btn" id="jumpBottomBtn" type="button">
        <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14"/><path d="m19 12-7 7-7-7"/></svg>
        <span>Jump to Latest</span>
      </button>

      <!-- Floating Remote Scroll HUD -->
      <div class="scroll-hud" id="scrollHud">
        <button class="hud-btn" id="scrollUpBtn" type="button" title="Hold or tap to scroll desktop overlay UP">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m18 15-6-6-6 6"/></svg>
        </button>
        <span class="hud-tag">SCRL</span>
        <button class="hud-btn" id="scrollDownBtn" type="button" title="Hold or tap to scroll desktop overlay DOWN">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>
        </button>
      </div>

      <div class="bottom-panel">
        <!-- Remote Icon Toolbar (Symbols only, matching desktop overlay) -->
        <div class="icon-toolbar" id="iconToolbar">
          <!-- Desktop Mode / Stealth Toggles -->
          <button class="ico-btn" id="passthroughBtn" type="button" title="Mouse Passthrough: When ON, desktop overlay ignores clicks for full stealth" aria-label="Mouse Passthrough">
            <svg class="ico-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 4.5V4a2 2 0 0 0-2-2 2 2 0 0 0-2 2v2"/><path d="M14.5 9a2 2 0 0 0-2-2 2 2 0 0 0-2 2v1.5"/><path d="M18 12.5a2 2 0 0 0-2-2 2 2 0 0 0-2 2V14"/><path d="m2 2 20 20"/><path d="M10 10v4a2 2 0 0 0 2 2h4"/><path d="M18 18a2 2 0 0 1-2 2H9.5a7.5 7.5 0 0 1-7.5-7.5V11a2 2 0 0 1 2-2h1.5"/></svg>
          </button>
          <button class="ico-btn" id="undetectableBtn" type="button" title="Undetectable: Ghost mode for screen sharing" aria-label="Undetectable">
            <svg class="ico-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 10h.01"/><path d="M15 10h.01"/><path d="M12 2a8 8 0 0 0-8 8v12l3-3 2.5 2.5L12 19l2.5 2.5L17 19l3 3V10a8 8 0 0 0-8-8z"/></svg>
          </button>
          <button class="ico-btn" id="visibilityBtn" type="button" title="Toggle Visibility: Hide or show desktop overlay window" aria-label="Toggle Visibility">
            <svg class="ico-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" y1="2" x2="22" y2="22"/></svg>
          </button>
          <button class="ico-btn" id="autoAnswerBtn" type="button" title="Auto Answer: Autonomous AI response when interviewer finishes speaking" aria-label="Auto Answer">
            <svg class="ico-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="18" rx="5"/><path d="M7.5 8.5v3a2 2 0 0 0 2 2h4.5"/><path d="M12.8 11.3 15.2 13.5l-2.4 2.2"/></svg>
          </button>
          <button class="ico-btn" id="fastModeBtn" type="button" title="Fast Response Mode: Ultra-low latency answers" aria-label="Fast Mode">
            <svg class="ico-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
          </button>
          <button class="ico-btn" id="interviewModeBtn" type="button" title="Interview Mode: Deep brainstorm vs standard recap" aria-label="Interview Mode">
            <svg class="ico-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="6" y1="3" x2="6" y2="15"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/></svg>
          </button>

          <div class="toolbar-divider"></div>

          <!-- Quick Action Buttons (Symbols only) -->
          <button class="ico-btn" data-action="whatToAnswer" type="button" title="What to Say" aria-label="What to Say">
            <svg class="ico-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>
          </button>
          <button class="ico-btn" data-action="codeHint" type="button" title="Code Hint" aria-label="Code Hint">
            <svg class="ico-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>
          </button>
          <button class="ico-btn" data-action="clarify" type="button" title="Clarify" aria-label="Clarify">
            <svg class="ico-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
          </button>
          <button class="ico-btn" data-action="brainstorm" type="button" title="Brainstorm" aria-label="Brainstorm">
            <svg class="ico-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/></svg>
          </button>
          <button class="ico-btn" data-action="answer" type="button" title="Answer (Record Voice)" aria-label="Answer">
            <svg class="ico-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg>
          </button>
          <button class="ico-btn" data-action="followUp" type="button" title="Follow Up" aria-label="Follow Up">
            <svg class="ico-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 10 20 15 15 20"/><path d="M4 4v7a4 4 0 0 0 4 4h12"/></svg>
          </button>
          <button class="ico-btn" data-action="dynamicAction4" type="button" title="Recap" aria-label="Recap">
            <svg class="ico-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/></svg>
          </button>
          <button class="ico-btn screenshot-btn" id="screenshotBtn" type="button" title="Capture desktop screenshot for AI prompt" aria-label="Capture Screenshot">
            <svg class="ico-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>
          </button>
          <input type="file" id="phoneCameraInput" accept="image/*" style="display:none;" />
          <button class="ico-btn camera-upload-btn" id="cameraUploadBtn" type="button" title="Upload mobile photo / camera" aria-label="Upload Photo">
            <svg class="ico-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
          </button>
        </div>

        <!-- Chat input -->
        <div class="input-row">
          <input class="chat-input" id="chatInput" type="text" placeholder="Ask anything…" autocomplete="off" autocorrect="off" spellcheck="false" />
          <button class="send-btn" id="sendBtn" type="button" aria-label="Send">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
          </button>
        </div>
      </div>

      <!-- Model Selector Drawer -->
      <div class="drawer-backdrop" id="drawerBackdrop"></div>
      <div class="drawer" id="modelDrawer">
        <div class="drawer-handle"></div>
        <div class="drawer-header">
          <div>
            <div class="drawer-title">Select AI Model</div>
            <div style="font-size:11.5px;color:var(--muted);margin-top:2px;">Real-time switch on desktop</div>
          </div>
          <button class="drawer-close" id="drawerClose" type="button">✕</button>
        </div>
        <div class="model-list" id="modelList">
          <!-- Populated dynamically via model-info event -->
        </div>
      </div>

      <div class="toast" id="toast" role="status"></div>
    </main>

    <script>
      (function () {
        const feed = document.getElementById('feed');
        const empty = document.getElementById('empty');
        const status = document.getElementById('status');
        const statusText = document.getElementById('statusText');
        const subtitle = document.getElementById('subtitle');
        const toast = document.getElementById('toast');
        const chatInput = document.getElementById('chatInput');
        const sendBtn = document.getElementById('sendBtn');
        const jumpBottomBtn = document.getElementById('jumpBottomBtn');
        const modelBtn = document.getElementById('modelBtn');
        const modelBtnText = document.getElementById('modelBtnText');
        const modelDrawer = document.getElementById('modelDrawer');
        const drawerBackdrop = document.getElementById('drawerBackdrop');
        const drawerClose = document.getElementById('drawerClose');
        const modelList = document.getElementById('modelList');

        // ───── Markdown renderer ─────────────────────────────────────────
        const HTML_ESCAPE = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
        function esc(str) { return String(str || '').replace(/[&<>"']/g, function (c) { return HTML_ESCAPE[c]; }); }

        // ───── Syntax highlighter ────────────────────────────────────────
        const HL_RULES = {
          py: [
            ['c', /^#[^\\n]*/],
            ['s', /^(?:"""[\\s\\S]*?(?:"""|$)|'''[\\s\\S]*?(?:'''|$)|"(?:[^"\\\\\\n]|\\\\.)*"|'(?:[^'\\\\\\n]|\\\\.)*')/],
            ['k', /^\\b(?:def|class|return|if|elif|else|for|while|in|is|not|and|or|import|from|as|with|try|except|finally|raise|lambda|yield|pass|break|continue|global|nonlocal|None|True|False|async|await|del|assert|match|case)\\b/],
            ['v', /^\\b(?:self|cls)\\b/],
            ['n', /^\\b(?:0x[0-9a-fA-F]+|0b[01]+|0o[0-7]+|\\d+\\.?\\d*(?:e[+-]?\\d+)?[jJ]?)\\b/],
            ['f', /^\\b[A-Za-z_]\\w*(?=\\s*\\()/],
            ['o', /^[+\\-*/%=<>!&|^~?:@]+/],
          ],
          js: [
            ['c', /^(?:\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?(?:\\*\\/|$))/],
            ['s', /^(?:\`(?:[^\`\\\\]|\\\\.)*(?:\`|$)|"(?:[^"\\\\\\n]|\\\\.)*"|'(?:[^'\\\\\\n]|\\\\.)*')/],
            ['k', /^\\b(?:const|let|var|function|return|if|else|for|while|do|break|continue|switch|case|default|new|delete|typeof|instanceof|in|of|throw|try|catch|finally|class|extends|super|null|undefined|true|false|async|await|yield|import|export|from|as|static|get|set|public|private|protected|interface|type|enum|namespace|implements|readonly|abstract|declare|void|never|any|unknown|keyof|infer|satisfies)\\b/],
            ['v', /^\\b(?:this|arguments|console|window|document|globalThis|process|require|module|exports)\\b/],
            ['n', /^\\b(?:0x[0-9a-fA-F]+|0b[01]+|\\d+\\.?\\d*(?:e[+-]?\\d+)?n?|\\.\\d+(?:e[+-]?\\d+)?)\\b/],
            ['f', /^\\b[A-Za-z_$][\\w$]*(?=\\s*\\()/],
            ['o', /^[+\\-*/%=<>!&|^~?:]+/],
          ],
        };

        function highlightCode(code, lang) {
          const rules = (lang === 'py' || lang === 'python') ? HL_RULES.py : HL_RULES.js;
          let i = 0; let out = ''; const len = code.length;
          while (i < len) {
            let matched = false;
            for (let r = 0; r < rules.length; r++) {
              const rule = rules[r];
              const slice = code.slice(i);
              const m = slice.match(rule[1]);
              if (m && m.index === 0) {
                out += '<span class="hl-' + rule[0] + '">' + esc(m[0]) + '</span>';
                i += m[0].length;
                matched = true;
                break;
              }
            }
            if (!matched) { out += esc(code[i]); i++; }
          }
          return out;
        }

        function renderMarkdown(md, isStreaming, role) {
          if (!md) return '';
          const fences = [];
          let norm = md.replace(/\\r\\n?/g, '\\n');
          norm = norm.replace(/^(?:[ \\t]*\`\`\`([a-zA-Z0-9_-]*)[ \\t]*\\n([\\s\\S]*?)(?:\\n[ \\t]*\`\`\`[ \\t]*$|\\n[ \\t]*\`\`\`[ \\t]*\\n|$)|[ \\t]*\`\`\`([a-zA-Z0-9_-]*)[ \\t]*\\n?([\\s\\S]*))$/gm, function (match, l1, c1, l2, c2) {
            const lang = (l1 || l2 || '').trim().toLowerCase();
            const code = c1 !== undefined ? c1 : (c2 || '');
            const open = c1 === undefined;
            const idx = fences.length;
            fences.push({ lang: lang, code: code, open: open });
            return '\\u0000FENCE' + idx + '\\u0000';
          });

          function renderInline(str) {
            return esc(str)
              .replace(/\\\`([^\\\`]+)\\\`/g, '<code class="inline">$1</code>')
              .replace(/\\*\\*\\*([^\\*]+)\\*\\*\\*/g, '<strong><em>$1</em></strong>')
              .replace(/\\*\\*([^\\*]+)\\*\\*/g, '<strong>$1</strong>')
              .replace(/\\*([^\\*]+)\\*/g, '<em>$1</em>');
          }

          const lines = norm.split('\\n');
          const out = [];
          for (let i = 0; i < lines.length; i++) {
            const raw = lines[i].trim();
            const fenceMatch = raw.match(/^\\u0000FENCE(\\d+)\\u0000$/);
            if (fenceMatch) {
              const f = fences[parseInt(fenceMatch[1], 10)];
              const langLabel = f.lang ? esc(f.lang) : 'code';
              const body = f.open ? esc(f.code) : highlightCode(f.code, f.lang);
              const showAutoType = !f.open && role !== 'interviewer';
              const trailing = f.open
                ? '<span class="codeblock-copy" aria-hidden="true">Streaming…</span>'
                : '<div class="codeblock-actions">' +
                    (showAutoType ? '<button type="button" class="codeblock-autotype" title="Type code into computer">⌨️ Auto-Type</button>' : '') +
                    '<button type="button" class="codeblock-copy">Copy</button>' +
                  '</div>';
              out.push(
                '<div class="codeblock' + (f.open ? ' streaming' : '') + '">' +
                '<div class="codeblock-head"><span>' + langLabel + '</span>' + trailing + '</div>' +
                '<pre><code>' + body + '</code></pre>' +
                '</div>'
              );
              continue;
            }
            if (!raw) continue;
            if (/^(-{3,}|_{3,}|\\*{3,})$/.test(raw)) { out.push('<hr />'); continue; }
            const h = raw.match(/^(#{1,3})\\s+(.+)$/);
            if (h) { out.push('<h' + h[1].length + '>' + renderInline(h[2]) + '</h' + h[1].length + '>'); continue; }
            if (raw.startsWith('- ') || raw.startsWith('* ')) {
              out.push('<ul><li>' + renderInline(raw.slice(2)) + '</li></ul>');
              continue;
            }
            out.push('<p>' + renderInline(raw) + '</p>');
          }
          return out.join('');
        }

        function bindCodeActions(root) {
          bindCodeCopy(root);
          bindCodeAutoType(root);
        }

        function bindCodeCopy(root) {
          const buttons = (root || feed).querySelectorAll('.codeblock-copy:not([data-bound])');
          buttons.forEach(function (btn) {
            btn.dataset.bound = '1';
            btn.addEventListener('click', async function (e) {
              e.stopPropagation();
              const block = btn.closest('.codeblock');
              const codeEl = block && block.querySelector('pre code');
              if (!codeEl) return;
              const text = codeEl.textContent || '';
              try {
                if (navigator.clipboard) await navigator.clipboard.writeText(text);
                btn.textContent = 'Copied'; btn.classList.add('copied');
                setTimeout(() => { btn.textContent = 'Copy'; btn.classList.remove('copied'); }, 1200);
              } catch (_) { showToast('Copy blocked'); }
            });
          });
        }

        function bindCodeAutoType(root) {
          const buttons = (root || feed).querySelectorAll('.codeblock-autotype:not([data-bound])');
          buttons.forEach(function (btn) {
            btn.dataset.bound = '1';
            btn.addEventListener('click', function (e) {
              e.stopPropagation();
              const block = btn.closest('.codeblock');
              const codeEl = block && block.querySelector('pre code');
              if (!codeEl) return;
              const text = codeEl.textContent || '';
              btn.textContent = '⏳ In 2s…';
              btn.classList.add('typing');
              sendCommand({ type: 'auto-type', code: text, countdownSec: 2 });
              setTimeout(function () {
                btn.textContent = '⌨️ Typing…';
              }, 2000);
              setTimeout(function () {
                btn.textContent = '✓ Typed';
                setTimeout(function () {
                  btn.textContent = '⌨️ Auto-Type';
                  btn.classList.remove('typing');
                }, 2000);
              }, 4500);
            });
          });
        }

        // ───── State ──────────────────────────────────────────────────────
        const params = new URLSearchParams(window.location.search);
        const token = params.get('t') || '';
        const messages = [];
        let messageIdCounter = 0;
        let live = null;
        const liveTranscripts = { interviewer: null, user: null };
        let socket = null;
        let reconnectTimer = null;
        let reconnectDelay = 800;
        let wakeLock = null;
        
        // Touch & Scroll Tracking
        let userScrolledUp = false;
        let activeModelId = 'gemini-3.7-flash';
        let availableModels = [
          { id: 'gemini-3.7-flash', name: 'Gemini 3.7 Flash', desc: 'Google (Fastest / Low Latency)' },
          { id: 'claude-3-7-sonnet', name: 'Claude 3.7 Sonnet', desc: 'Anthropic (Deep Reasoning)' },
          { id: 'gpt-4o', name: 'GPT-4o', desc: 'OpenAI (Balanced)' },
          { id: 'llama-3.3-70b-versatile', name: 'Llama 3.3 70B', desc: 'Groq (Ultra-Fast)' },
          { id: 'qwen/qwen-2.5-coder-32b-instruct', name: 'Qwen 2.5 Coder', desc: 'Groq (Coding Specialist)' },
          { id: 'deepseek-chat', name: 'DeepSeek V3', desc: 'DeepSeek (Coding & Math)' },
          { id: 'ollama', name: 'Local Ollama', desc: 'On-Device / Private' },
        ];

        // ───── Mobile Wake Lock & Lifecycle ────────────────────────────────
        async function acquireWakeLock() {
          try {
            if ('wakeLock' in navigator && document.visibilityState === 'visible' && !wakeLock) {
              wakeLock = await navigator.wakeLock.request('screen');
              wakeLock.addEventListener('release', () => { wakeLock = null; });
            }
          } catch (_) {}
        }

        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') {
            acquireWakeLock();
            if (!socket || socket.readyState === WebSocket.CLOSED || socket.readyState === WebSocket.CLOSING) {
              clearTimeout(reconnectTimer);
              reconnectDelay = 200;
              connect();
            }
          }
        });
        document.addEventListener('touchstart', acquireWakeLock, { once: true, passive: true });
        document.addEventListener('click', acquireWakeLock, { once: true, passive: true });

        function showToast(text) {
          toast.textContent = text;
          toast.classList.add('show');
          setTimeout(() => toast.classList.remove('show'), 1400);
        }

        function setConnected(isConnected) {
          status.classList.toggle('connected', isConnected);
          statusText.textContent = isConnected ? 'Live' : 'Offline';
          subtitle.textContent = isConnected ? 'Live mirror active' : 'Reconnecting…';
          sendBtn.disabled = !isConnected;
          document.querySelectorAll('.qa-btn').forEach((b) => { b.disabled = !isConnected; });
        }

        function fmtTime(value) {
          const d = value ? new Date(value) : new Date();
          return Number.isNaN(d.getTime()) ? '' : d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        }

        // ───── Scroll Management ──────────────────────────────────────────
        function checkScroll() {
          const dist = feed.scrollHeight - feed.clientHeight - feed.scrollTop;
          if (dist > 80) {
            userScrolledUp = true;
            jumpBottomBtn.classList.add('show');
          } else {
            userScrolledUp = false;
            jumpBottomBtn.classList.remove('show');
          }
        }

        feed.addEventListener('scroll', checkScroll, { passive: true });
        feed.addEventListener('touchstart', () => {}, { passive: true });

        function scrollToLatest(force) {
          if (force || !userScrolledUp) {
            feed.scrollTop = feed.scrollHeight;
          }
        }

        jumpBottomBtn.addEventListener('click', () => {
          userScrolledUp = false;
          jumpBottomBtn.classList.remove('show');
          feed.scrollTo({ top: feed.scrollHeight, behavior: 'smooth' });
        });

        // ───── Rendering (Incremental & DOM-Preserving) ────────────────────
        function buildCard(m, opts) {
          if (m.type === 'screenshot-queued') {
            const card = document.createElement('article');
            card.className = 'card screenshot-card';
            let previewHtml = '';
            if (m.preview) {
              previewHtml = '<div style="margin-top:8px;border-radius:6px;overflow:hidden;border:1px solid var(--line-soft);background:#000;max-height:180px;display:flex;align-items:center;justify-content:center;"><img src="' + esc(m.preview) + '" alt="Screenshot Preview" style="max-width:100%;max-height:180px;object-fit:contain;display:block;" /></div>';
            }
            card.innerHTML = '<div class="meta"><span class="role"><span class="pip"></span><span>📷 Screenshot Captured</span></span><span>' + fmtTime(m.createdAt) + '</span></div>' + previewHtml;
            return card;
          }

          const card = document.createElement('article');
          const isInterviewer = m.role === 'interviewer' || m.speaker === 'interviewer';
          const isLiveSpeech = opts && opts.liveSpeech;
          const isLiveAssistant = opts && opts.live;
          card.className = 'card' + 
            (m.role === 'user' ? ' user' : '') + 
            (isInterviewer ? ' interviewer' : '') + 
            (isLiveAssistant ? ' live' : '') + 
            (isLiveSpeech ? ' speech-live' : '');
          if (isLiveSpeech && m.role === 'user') card.className += ' user';

          const labelTagClass = isInterviewer ? 'label-tag interviewer' : 'label-tag';
          const labelText = isLiveSpeech ? (isInterviewer ? 'Interviewer Speaking…' : 'You Speaking…') : m.label;
          const labelHtml = labelText ? '<span class="' + labelTagClass + '">' + esc(labelText) + '</span>' : '';
          const roleClass = isInterviewer ? 'role interviewer' : (m.role === 'user' ? 'role user' : 'role');
          const roleText = isInterviewer ? 'Interviewer' : (m.role === 'user' ? 'You' : 'Assistant');
          
          let contentHtml = '';
          if (m.role === 'user' || isInterviewer) {
            contentHtml = '<div class="content" style="white-space:pre-wrap;">' + esc(m.content) + (isLiveSpeech ? '<span class="speech-cursor">●</span>' : '') + '</div>';
          } else {
            contentHtml = '<div class="content">' + renderMarkdown(m.content || '', isLiveAssistant, m.role) + (isLiveAssistant ? '<span class="caret"></span>' : '') + '</div>';
          }

          const badgeHtml = isLiveSpeech 
            ? '<span class="badge speech-badge" style="display:inline-block;">Live Audio</span>'
            : (isLiveAssistant ? '<span class="badge">Live</span>' : '');

          card.innerHTML =
            '<div class="meta">' +
              '<span class="' + roleClass + '"><span class="pip' + (isLiveSpeech ? ' pulse' : '') + '"></span><span>' + roleText + '</span></span>' +
              labelHtml +
              badgeHtml +
              '<span>' + fmtTime(m.createdAt) + '</span>' +
            '</div>' + contentHtml;

          bindCodeActions(card);
          return card;
        }

        function checkEmptyState() {
          const hasAny = messages.length > 0 || !!live || !!liveTranscripts.interviewer || !!liveTranscripts.user;
          empty.style.display = hasAny ? 'none' : 'grid';
        }

        function render() {
          checkEmptyState();
          for (const m of messages) {
            const cardId = 'card-' + m.id;
            if (!document.getElementById(cardId)) {
              const card = buildCard(m);
              card.id = cardId;
              feed.appendChild(card);
            }
          }
          scrollToLatest();
        }

        let liveRaf = 0;
        function flushLive() {
          liveRaf = 0;
          if (!live) return;
          checkEmptyState();
          const liveCardId = 'live-assistant-' + live.streamId;
          let card = document.getElementById(liveCardId);
          if (!card) {
            card = buildCard({ id: 'live:' + live.streamId, role: 'assistant', content: live.content, createdAt: live.createdAt }, { live: true });
            card.id = liveCardId;
            feed.appendChild(card);
            scrollToLatest(true);
            return;
          }
          const content = card.querySelector('.content');
          if (content) {
            content.innerHTML = renderMarkdown(live.content, true, 'assistant') + '<span class="caret"></span>';
            bindCodeActions(content);
          }
          scrollToLatest();
        }

        function appendLiveToken(streamId, token, isReplay) {
          if (!live || live.streamId !== streamId) {
            live = { streamId, content: '', createdAt: new Date().toISOString() };
          }
          if (isReplay) {
            live.content = token;
          } else {
            live.content += token;
          }
          if (!liveRaf) {
            liveRaf = requestAnimationFrame ? requestAnimationFrame(flushLive) : setTimeout(flushLive, 16);
          }
        }

        function finalizeLive(streamId, content, createdAt, label) {
          if (liveRaf) { cancelAnimationFrame(liveRaf); liveRaf = 0; }
          const liveCardId = 'live-assistant-' + streamId;
          const liveEl = document.getElementById(liveCardId);
          if (liveEl) liveEl.remove();

          const finalContent = content || (live && live.streamId === streamId ? live.content : '');
          const finalTime = createdAt || (live && live.streamId === streamId ? live.createdAt : new Date().toISOString());
          live = null;

          if (finalContent && finalContent.trim()) {
            const msgId = 'a:' + streamId;
            const msgObj = { id: msgId, role: 'assistant', content: finalContent, createdAt: finalTime, label: label || undefined };
            const existingIdx = messages.findIndex((m) => m.id === msgId);
            if (existingIdx >= 0) {
              messages[existingIdx] = msgObj;
            } else {
              messages.push(msgObj);
            }
            checkEmptyState();
            let card = document.getElementById('card-' + msgId);
            if (!card) {
              card = buildCard(msgObj);
              card.id = 'card-' + msgId;
              feed.appendChild(card);
            } else {
              const contentEl = card.querySelector('.content');
              if (contentEl) {
                contentEl.innerHTML = renderMarkdown(finalContent, false, 'assistant');
                bindCodeActions(contentEl);
              }
            }
            scrollToLatest(true);
          }
        }

        function formatFallbackModel(id) {
          if (!id) return 'Default Model';
          if (id === 'gpt-oss-120b') return 'GPT-OSS 120B (Cerebras)';
          if (id === 'gemma-4-31b') return 'Gemma 4 31B (Cerebras)';
          if (id === 'llama3.3-70b') return 'Llama 3.3 70B (Cerebras)';
          if (id === 'llama3.1-8b') return 'Llama 3.1 8B (Cerebras)';
          if (id === 'qwen/qwen3.6-27b') return 'Groq Qwen 3.6 (Vision)';
          if (id === 'openai/gpt-oss-120b') return 'Groq GPT-OSS 120B';
          if (id === 'deepseek-r1-distill-llama-70b') return 'Groq DeepSeek R1 70B';
          if (id.startsWith('gemini-')) return 'Gemini ' + id.replace('gemini-', '').replace(/-/g, ' ');
          if (id.startsWith('gpt-')) return id.toUpperCase();
          if (id.startsWith('claude-')) return 'Claude ' + id.replace('claude-', '').replace(/-/g, ' ');
          if (id.startsWith('deepseek-')) return 'DeepSeek ' + id.replace('deepseek-', '').replace(/-/g, ' ');
          if (id.startsWith('ollama-')) return id.replace('ollama-', '') + ' (Local Ollama)';
          if (id.includes(':free')) return id.split(':')[0] + ' (Free)';
          return id;
        }

        // ───── Model Selector Drawer ──────────────────────────────────────
        function updateModelUI(modelId, models) {
          if (modelId) activeModelId = modelId;
          if (models && models.length) availableModels = models;

          let active = availableModels.find((m) => m.id === activeModelId);
          if (!active && activeModelId) {
            active = { id: activeModelId, name: formatFallbackModel(activeModelId), desc: 'Active Model' };
            availableModels.unshift(active);
          }
          modelBtnText.textContent = active ? active.name : formatFallbackModel(activeModelId);

          modelList.innerHTML = '';
          availableModels.forEach((m) => {
            const item = document.createElement('button');
            item.className = 'model-item' + (m.id === activeModelId ? ' active' : '');
            item.type = 'button';
            item.innerHTML =
              '<div>' +
                '<div class="model-item-title">' + esc(m.name) + '</div>' +
                (m.desc ? '<div class="model-item-desc">' + esc(m.desc) + '</div>' : '') +
              '</div>' +
              '<div class="model-check">✓</div>';
            item.addEventListener('click', () => {
              activeModelId = m.id;
              updateModelUI(m.id, availableModels);
              sendCommand({ type: 'set-model', model: m.id });
              closeDrawer();
              showToast('Switched to ' + m.name);
            });
            modelList.appendChild(item);
          });
        }

        function openDrawer() {
          modelDrawer.classList.add('open');
          drawerBackdrop.classList.add('open');
        }
        function closeDrawer() {
          modelDrawer.classList.remove('open');
          drawerBackdrop.classList.remove('open');
        }

        modelBtn.addEventListener('click', openDrawer);
        drawerClose.addEventListener('click', closeDrawer);
        drawerBackdrop.addEventListener('click', closeDrawer);

        // ───── Communication ──────────────────────────────────────────────
        function sendCommand(cmd) {
          if (socket && socket.readyState === WebSocket.OPEN) {
            try { socket.send(JSON.stringify(cmd)); } catch (_) {}
          }
        }

        function handleEvent(ev) {
          if (!ev || typeof ev !== 'object') return;

          if (ev.type === 'model-info') {
            updateModelUI(ev.model, ev.availableModels);
            return;
          }
          if (ev.type === 'history' && Array.isArray(ev.messages)) {
            messages.length = 0;
            for (const m of ev.messages) messages.push(m);
            live = null;
            liveTranscripts.interviewer = null;
            liveTranscripts.user = null;

            feed.querySelectorAll('.card').forEach((c) => c.remove());
            checkEmptyState();
            for (const m of messages) {
              const card = buildCard(m);
              card.id = 'card-' + m.id;
              feed.appendChild(card);
            }
            scrollToLatest(true);
            return;
          }
          if (ev.type === 'user') {
            const msgObj = { id: ev.id, role: 'user', content: ev.content, createdAt: ev.createdAt };
            messages.push(msgObj);
            checkEmptyState();
            const card = buildCard(msgObj);
            card.id = 'card-' + ev.id;
            feed.appendChild(card);
            scrollToLatest(true);
            return;
          }
          if (ev.type === 'transcript') {
            const speaker = ev.speaker === 'user' ? 'user' : 'interviewer';
            const liveCardId = 'live-tx-' + speaker;
            if (ev.final === false) {
              const liveObj = {
                id: liveCardId,
                speaker,
                role: ev.role || speaker,
                content: ev.content,
                label: ev.label,
                createdAt: ev.createdAt || new Date().toISOString(),
              };
              liveTranscripts[speaker] = liveObj;
              checkEmptyState();

              let card = document.getElementById(liveCardId);
              if (!card) {
                card = buildCard(liveObj, { liveSpeech: true });
                card.id = liveCardId;
                feed.appendChild(card);
              } else {
                const contentEl = card.querySelector('.content');
                if (contentEl) {
                  contentEl.innerHTML = esc(ev.content) + '<span class="speech-cursor">●</span>';
                }
              }
              scrollToLatest();
              return;
            }

            // Finalized transcript: remove live indicator and persist card
            liveTranscripts[speaker] = null;
            const liveEl = document.getElementById(liveCardId);
            if (liveEl) liveEl.remove();

            const msgObj = {
              id: ev.id,
              role: ev.role || speaker,
              content: ev.content,
              createdAt: ev.createdAt || new Date().toISOString(),
              label: ev.label,
              speaker,
            };
            const existingIdx = messages.findIndex((m) => m.id === ev.id);
            if (existingIdx >= 0) {
              messages[existingIdx] = msgObj;
            } else {
              messages.push(msgObj);
            }
            checkEmptyState();

            let card = document.getElementById('card-' + ev.id);
            if (!card) {
              card = buildCard(msgObj);
              card.id = 'card-' + ev.id;
              feed.appendChild(card);
            } else {
              const contentEl = card.querySelector('.content');
              if (contentEl) contentEl.textContent = ev.content;
            }
            scrollToLatest(true);
            return;
          }
          if (ev.type === 'token') {
            appendLiveToken(String(ev.streamId), String(ev.token || ''), Boolean(ev.isReplay));
            return;
          }
          if (ev.type === 'done') {
            finalizeLive(String(ev.streamId), ev.content, ev.createdAt, ev.label);
            return;
          }
          if (ev.type === 'error') {
            if (live && live.streamId === String(ev.streamId)) {
              live.content += '\n\n[error: ' + (ev.message || 'stream failed') + ']';
              flushLive();
              live = null;
            }
            showToast('Stream error');
            return;
          }
          if (ev.type === 'assistant') {
            const msgObj = { id: ev.id, role: 'assistant', content: ev.content, createdAt: ev.createdAt, label: ev.label };
            messages.push(msgObj);
            checkEmptyState();
            const card = buildCard(msgObj);
            card.id = 'card-' + ev.id;
            feed.appendChild(card);
            scrollToLatest(true);
            return;
          }
          if (ev.type === 'modes-status') {
            updateModesUI(ev.modes);
            return;
          }
          if (ev.type === 'passthrough-status') {
            updateModesUI({ passthrough: ev.enabled });
            return;
          }
          if (ev.type === 'ack') {
            showToast(ev.message || ev.action);
            if (ev.action === 'screenshot') {
              const id = 'ack-' + Date.now() + '-' + (++messageIdCounter);
              const msgObj = { id, type: 'screenshot-queued', preview: ev.preview, createdAt: new Date().toISOString() };
              messages.push(msgObj);
              checkEmptyState();
              const card = buildCard(msgObj);
              card.id = 'card-' + id;
              feed.appendChild(card);
              scrollToLatest(true);
            }
            return;
          }
        }

        function connect() {
          clearTimeout(reconnectTimer);
          const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
          const url = proto + '//' + window.location.host + '/ws?t=' + encodeURIComponent(token);
          try { socket = new WebSocket(url); } catch (e) { scheduleReconnect(); return; }

          socket.addEventListener('open', () => {
            setConnected(true);
            reconnectDelay = 800;
            acquireWakeLock();
          });
          socket.addEventListener('close', (ev) => {
            setConnected(false);
            if (ev.code === 4401) { subtitle.textContent = 'Pairing token rejected'; return; }
            scheduleReconnect();
          });
          socket.addEventListener('error', () => {
            try { socket && socket.close(); } catch (e) {}
          });
          socket.addEventListener('message', (event) => {
            try { handleEvent(JSON.parse(event.data)); } catch (e) {}
          });
        }

        function scheduleReconnect() {
          clearTimeout(reconnectTimer);
          reconnectTimer = setTimeout(connect, Math.min(reconnectDelay, 8000));
          reconnectDelay = Math.min(reconnectDelay * 1.6, 8000);
        }

        // ───── Mode State & Interaction Handlers ──────────────────────────
        let currentModes = {
          passthrough: false,
          undetectable: false,
          visibility: true,
          autoAnswer: false,
          fastMode: false,
          interviewMode: false,
        };

        function updateModesUI(modes) {
          if (!modes) return;
          currentModes = Object.assign({}, currentModes, modes);

          const passthroughBtn = document.getElementById('passthroughBtn');
          if (passthroughBtn) {
            passthroughBtn.classList.toggle('active', !!currentModes.passthrough);
            passthroughBtn.title = currentModes.passthrough ? 'Mouse Passthrough: ON (Stealth)' : 'Mouse Passthrough: OFF';
          }

          const undetectableBtn = document.getElementById('undetectableBtn');
          if (undetectableBtn) {
            undetectableBtn.classList.toggle('active', !!currentModes.undetectable);
            undetectableBtn.title = currentModes.undetectable ? 'Undetectable: ON (Ghost mode)' : 'Undetectable: OFF';
          }

          const visibilityBtn = document.getElementById('visibilityBtn');
          if (visibilityBtn) {
            // When overlay is hidden, highlight red stealth indicator
            visibilityBtn.classList.toggle('active', !currentModes.visibility);
            visibilityBtn.title = currentModes.visibility ? 'Desktop Window: VISIBLE (Tap to Hide)' : 'Desktop Window: HIDDEN (Tap to Show)';
          }

          const autoAnswerBtn = document.getElementById('autoAnswerBtn');
          if (autoAnswerBtn) {
            autoAnswerBtn.classList.toggle('active', !!currentModes.autoAnswer);
            autoAnswerBtn.title = currentModes.autoAnswer ? 'Auto Answer: ON' : 'Auto Answer: OFF';
          }

          const fastModeBtn = document.getElementById('fastModeBtn');
          if (fastModeBtn) {
            fastModeBtn.classList.toggle('active', !!currentModes.fastMode);
            fastModeBtn.title = currentModes.fastMode ? 'Fast Response Mode: ON' : 'Fast Response Mode: OFF';
          }

          const interviewModeBtn = document.getElementById('interviewModeBtn');
          if (interviewModeBtn) {
            interviewModeBtn.classList.toggle('active', !!currentModes.interviewMode);
            interviewModeBtn.title = currentModes.interviewMode ? 'Interview Mode (Brainstorm): ON' : 'Interview Mode (Recap): OFF';
          }
        }

        const passthroughBtn = document.getElementById('passthroughBtn');
        if (passthroughBtn) {
          passthroughBtn.addEventListener('click', () => {
            const next = !currentModes.passthrough;
            updateModesUI({ passthrough: next });
            sendCommand({ type: 'action', action: 'togglePassthrough' });
            showToast(next ? 'Mouse Passthrough ON' : 'Mouse Passthrough OFF');
          });
        }

        const undetectableBtn = document.getElementById('undetectableBtn');
        if (undetectableBtn) {
          undetectableBtn.addEventListener('click', () => {
            const next = !currentModes.undetectable;
            updateModesUI({ undetectable: next });
            sendCommand({ type: 'action', action: 'toggleUndetectable' });
            showToast(next ? 'Undetectable Mode ON (Ghost)' : 'Undetectable Mode OFF');
          });
        }

        const visibilityBtn = document.getElementById('visibilityBtn');
        if (visibilityBtn) {
          visibilityBtn.addEventListener('click', () => {
            const next = !currentModes.visibility;
            updateModesUI({ visibility: next });
            sendCommand({ type: 'action', action: 'toggleVisibility' });
            showToast(next ? 'Desktop Window Visible' : 'Desktop Window Hidden');
          });
        }

        const autoAnswerBtn = document.getElementById('autoAnswerBtn');
        if (autoAnswerBtn) {
          autoAnswerBtn.addEventListener('click', () => {
            const next = !currentModes.autoAnswer;
            updateModesUI({ autoAnswer: next });
            sendCommand({ type: 'action', action: 'toggleAutoAnswer' });
            showToast(next ? 'Auto Answer ON' : 'Auto Answer OFF');
          });
        }

        const fastModeBtn = document.getElementById('fastModeBtn');
        if (fastModeBtn) {
          fastModeBtn.addEventListener('click', () => {
            const next = !currentModes.fastMode;
            updateModesUI({ fastMode: next });
            sendCommand({ type: 'action', action: 'toggleFastMode' });
            showToast(next ? 'Fast Mode ON' : 'Fast Mode OFF');
          });
        }

        const interviewModeBtn = document.getElementById('interviewModeBtn');
        if (interviewModeBtn) {
          interviewModeBtn.addEventListener('click', () => {
            const next = !currentModes.interviewMode;
            updateModesUI({ interviewMode: next });
            sendCommand({ type: 'action', action: 'toggleInterviewMode' });
            showToast(next ? 'Interview Mode (Brainstorm) ON' : 'Interview Mode (Recap)');
          });
        }

        function submitChat() {
          const msg = chatInput.value.trim();
          if (!msg) return;
          sendCommand({ type: 'chat', message: msg });
          chatInput.value = '';
          userScrolledUp = false;
        }
        sendBtn.addEventListener('click', submitChat);
        chatInput.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') { e.preventDefault(); submitChat(); }
        });

        document.querySelectorAll('.ico-btn[data-action]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const action = btn.dataset.action;
            const title = btn.title || action;
            sendCommand({ type: 'action', action });
            btn.classList.add('working');
            userScrolledUp = false;
            showToast(title);
            setTimeout(() => btn.classList.remove('working'), 1200);
          });
        });

        document.getElementById('screenshotBtn').addEventListener('click', () => {
          sendCommand({ type: 'screenshot' });
          showToast('Capturing…');
        });

        const cameraInput = document.getElementById('phoneCameraInput');
        const cameraBtn = document.getElementById('cameraUploadBtn');
        if (cameraBtn && cameraInput) {
          cameraBtn.addEventListener('click', () => {
            cameraInput.click();
          });
          cameraInput.addEventListener('change', () => {
            const file = cameraInput.files && cameraInput.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = () => {
              const base64Data = reader.result;
              if (typeof base64Data === 'string') {
                sendCommand({ type: 'upload-image', data: base64Data });
                showToast('Uploading photo…');
              }
              cameraInput.value = '';
            };
            reader.readAsDataURL(file);
          });
        }

        // Remote Continuous & Tap Scroll Controller for Floating Scroll HUD
        function bindContinuousScroll(elementId, action, phoneScrollDelta) {
          const btn = document.getElementById(elementId);
          if (!btn) return;
          let timer = null;
          let interval = null;

          const doScroll = () => {
            sendCommand({ type: 'action', action });
            if (feed) {
              userScrolledUp = action === 'scrollUp';
              feed.scrollBy({ top: phoneScrollDelta, behavior: 'smooth' });
            }
          };

          const start = (e) => {
            if (e.cancelable) e.preventDefault();
            btn.classList.add('pressed');
            doScroll();
            timer = setTimeout(() => {
              interval = setInterval(doScroll, 120);
            }, 300);
          };

          const stop = () => {
            btn.classList.remove('pressed');
            if (timer) clearTimeout(timer);
            if (interval) clearInterval(interval);
            timer = null;
            interval = null;
          };

          btn.addEventListener('mousedown', start);
          btn.addEventListener('mouseup', stop);
          btn.addEventListener('mouseleave', stop);
          btn.addEventListener('touchstart', start, { passive: false });
          btn.addEventListener('touchend', stop);
          btn.addEventListener('touchcancel', stop);
        }

        bindContinuousScroll('scrollUpBtn', 'scrollUp', -180);
        bindContinuousScroll('scrollDownBtn', 'scrollDown', 180);

        updateModelUI(activeModelId, availableModels);
        connect();
      })();
    </script>
  </body>
</html>
`;
