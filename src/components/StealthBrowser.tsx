import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  RotateCcw,
  Search,
  Lock,
  ShieldCheck,
  EyeOff,
  Globe,
  X,
  Minus,
  Square,
  Home,
  Pin,
  PinOff,
  ExternalLink,
} from 'lucide-react';

const QUICK_BOOKMARKS = [
  { name: 'Google', url: 'https://www.google.com' },
  { name: 'LeetCode', url: 'https://leetcode.com' },
  { name: 'GitHub', url: 'https://github.com' },
  { name: 'ChatGPT', url: 'https://chatgpt.com' },
  { name: 'Claude', url: 'https://claude.ai' },
  { name: 'StackOverflow', url: 'https://stackoverflow.com' },
  { name: 'MDN Web Docs', url: 'https://developer.mozilla.org' },
];

export default function StealthBrowser() {
  const initialUrl = 'https://www.google.com';

  const [urlInput, setUrlInput] = useState(initialUrl);
  const [currentUrl, setCurrentUrl] = useState(initialUrl);
  const [pageTitle, setPageTitle] = useState('New Tab');
  const [isLoading, setIsLoading] = useState(false);
  const [canGoBack, setCanGoBack] = useState(false);
  const [canGoForward, setCanGoForward] = useState(false);
  const [isPinned, setIsPinned] = useState(false);

  const webviewRef = useRef<any>(null);

  const isMac = typeof navigator !== 'undefined' && navigator.userAgent.includes('Mac');
  const chromeUserAgent = typeof navigator !== 'undefined'
    ? navigator.userAgent.replace(/\s*Electron\/[\d\.]+/g, '')
    : isMac
    ? 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.7871.47 Safari/537.36'
    : 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.7871.47 Safari/537.36';

  const navigateTo = (rawInput: string) => {
    let target = rawInput.trim();
    if (!target) return;

    if (!/^https?:\/\//i.test(target)) {
      if (/^[a-zA-Z0-9-]+\.[a-zA-Z]{2,}(:\d+)?(\/.*)?$/i.test(target)) {
        target = 'https://' + target;
      } else {
        target = `https://www.google.com/search?q=${encodeURIComponent(target)}`;
      }
    }

    setUrlInput(target);
    setCurrentUrl(target);

    if (webviewRef.current) {
      webviewRef.current.loadURL(target);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      navigateTo(urlInput);
    }
  };

  const handleBack = () => {
    if (webviewRef.current && webviewRef.current.canGoBack()) {
      webviewRef.current.goBack();
    }
  };

  const handleForward = () => {
    if (webviewRef.current && webviewRef.current.canGoForward()) {
      webviewRef.current.goForward();
    }
  };

  const handleReload = () => {
    if (webviewRef.current) {
      if (isLoading) {
        webviewRef.current.stop();
      } else {
        webviewRef.current.reload();
      }
    }
  };

  const handleHome = () => {
    navigateTo('https://www.google.com');
  };

  const handleTogglePin = () => {
    const next = !isPinned;
    setIsPinned(next);
    window.electronAPI?.browserSetAlwaysOnTop?.(next);
  };

  const handleMinimize = () => {
    window.electronAPI?.browserMinimize?.();
  };

  const handleMaximize = () => {
    window.electronAPI?.browserMaximize?.();
  };

  const handleClose = () => {
    window.electronAPI?.browserClose?.();
  };

  useEffect(() => {
    const webview = webviewRef.current;
    if (!webview) return;

    const onStartLoading = () => setIsLoading(true);
    const onStopLoading = () => {
      setIsLoading(false);
      try {
        setCanGoBack(webview.canGoBack());
        setCanGoForward(webview.canGoForward());
        const u = webview.getURL();
        if (u && u !== 'about:blank') {
          setUrlInput(u);
          setCurrentUrl(u);
        }
      } catch {}
    };

    const onNavigate = (e: any) => {
      if (e.url) {
        setUrlInput(e.url);
        setCurrentUrl(e.url);
      }
    };

    const onTitleUpdated = (e: any) => {
      if (e.title) {
        setPageTitle(e.title);
      }
    };

    const onNewWindow = (e: any) => {
      if (e.url) {
        webview.loadURL(e.url);
      }
    };

    const onPermissionRequest = (e: any) => {
      if (e.request && typeof e.request.allow === 'function') {
        e.request.allow();
      }
    };

    webview.addEventListener('did-start-loading', onStartLoading);
    webview.addEventListener('did-stop-loading', onStopLoading);
    webview.addEventListener('did-navigate', onNavigate);
    webview.addEventListener('did-navigate-in-page', onNavigate);
    webview.addEventListener('page-title-updated', onTitleUpdated);
    webview.addEventListener('new-window', onNewWindow);
    webview.addEventListener('permissionrequest', onPermissionRequest);

    return () => {
      try {
        webview.removeEventListener('did-start-loading', onStartLoading);
        webview.removeEventListener('did-stop-loading', onStopLoading);
        webview.removeEventListener('did-navigate', onNavigate);
        webview.removeEventListener('did-navigate-in-page', onNavigate);
        webview.removeEventListener('page-title-updated', onTitleUpdated);
        webview.removeEventListener('new-window', onNewWindow);
        webview.removeEventListener('permissionrequest', onPermissionRequest);
      } catch {}
    };
  }, []);

  // Fetch initial URL on mount and listen to programmatic navigation requests from main
  useEffect(() => {
    window.electronAPI?.getInitialBrowserUrl?.().then((initial) => {
      if (initial && initial !== 'https://www.google.com') {
        navigateTo(initial);
      }
    });

    const unsubscribe = window.electronAPI?.onStealthBrowserNavigate?.((url: string) => {
      navigateTo(url);
    });
    return () => unsubscribe?.();
  }, []);

  return (
    <div className="w-screen h-screen flex flex-col bg-[#121214] text-slate-100 select-none overflow-hidden font-sans">
      {/* Sleek Draggable Titlebar & Controls */}
      <header
        className="h-11 bg-[#18181b]/95 border-b border-white/10 flex items-center justify-between px-3 shrink-0 relative"
        style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
      >
        {/* Left: Window branding & Stealth Badge */}
        <div
          className="flex items-center gap-2.5"
          style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
        >
          <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-white/5 border border-white/10">
            <Globe size={14} className="text-blue-400" />
            <span className="text-[12px] font-medium text-slate-200">Stealth Browser</span>
          </div>

          <div
            className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-[11px] font-medium group relative cursor-help"
            title="Content Protection Active (NSWindowSharingNone). 100% invisible to Zoom, Google Meet, Microsoft Teams, Slack, OBS & screen recordings."
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <EyeOff size={11} />
            <span>Undetectable</span>
          </div>
        </div>

        {/* Center: Title */}
        <div className="absolute left-1/2 -translate-x-1/2 max-w-[36%] truncate text-center text-[12px] text-slate-400 font-normal pointer-events-none">
          {pageTitle}
        </div>

        {/* Right: Window Controls */}
        <div
          className="flex items-center gap-1"
          style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
        >
          <button
            onClick={handleTogglePin}
            className={`p-1.5 rounded-md text-slate-400 hover:text-slate-200 transition-colors ${
              isPinned ? 'bg-blue-500/20 text-blue-400' : 'hover:bg-white/10'
            }`}
            title={isPinned ? 'Unpin from top' : 'Always on top'}
          >
            {isPinned ? <PinOff size={13} /> : <Pin size={13} />}
          </button>
          <button
            onClick={handleMinimize}
            className="p-1.5 rounded-md text-slate-400 hover:text-slate-200 hover:bg-white/10 transition-colors"
            title="Minimize"
          >
            <Minus size={13} />
          </button>
          <button
            onClick={handleMaximize}
            className="p-1.5 rounded-md text-slate-400 hover:text-slate-200 hover:bg-white/10 transition-colors"
            title="Maximize"
          >
            <Square size={12} />
          </button>
          <button
            onClick={handleClose}
            className="p-1.5 rounded-md text-slate-400 hover:text-red-400 hover:bg-red-500/15 transition-colors"
            title="Close"
          >
            <X size={14} />
          </button>
        </div>
      </header>

      {/* Navigation & Address Bar */}
      <div className="h-10 bg-[#151518] border-b border-white/5 flex items-center gap-2 px-3 shrink-0">
        <div className="flex items-center gap-1 text-slate-400">
          <button
            onClick={handleBack}
            disabled={!canGoBack}
            className={`p-1.5 rounded-md transition-colors ${
              canGoBack ? 'hover:bg-white/10 hover:text-slate-100 cursor-pointer' : 'opacity-30 cursor-not-allowed'
            }`}
            title="Back"
          >
            <ArrowLeft size={15} />
          </button>
          <button
            onClick={handleForward}
            disabled={!canGoForward}
            className={`p-1.5 rounded-md transition-colors ${
              canGoForward ? 'hover:bg-white/10 hover:text-slate-100 cursor-pointer' : 'opacity-30 cursor-not-allowed'
            }`}
            title="Forward"
          >
            <ArrowRight size={15} />
          </button>
          <button
            onClick={handleReload}
            className="p-1.5 rounded-md hover:bg-white/10 hover:text-slate-100 transition-colors cursor-pointer"
            title={isLoading ? 'Stop' : 'Reload'}
          >
            <RotateCcw size={14} className={isLoading ? 'animate-spin text-blue-400' : ''} />
          </button>
          <button
            onClick={handleHome}
            className="p-1.5 rounded-md hover:bg-white/10 hover:text-slate-100 transition-colors cursor-pointer"
            title="Home"
          >
            <Home size={15} />
          </button>
        </div>

        {/* Address / Search Input */}
        <div className="flex-1 flex items-center relative">
          <div className="w-full relative flex items-center">
            <span className="absolute left-2.5 text-slate-500 pointer-events-none">
              {currentUrl.startsWith('https://') ? (
                <Lock size={12} className="text-emerald-400/80" />
              ) : (
                <Search size={12} />
              )}
            </span>
            <input
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Search Google or type a URL..."
              className="w-full bg-[#202024] hover:bg-[#252529] focus:bg-[#28282d] text-[13px] text-slate-100 pl-8 pr-16 py-1.5 rounded-lg border border-white/10 focus:border-blue-500/60 focus:outline-none transition-all"
            />
            <button
              onClick={() => navigateTo(urlInput)}
              className="absolute right-1 px-2.5 py-1 rounded-md text-[11px] font-medium bg-blue-600/80 hover:bg-blue-600 text-white transition-colors cursor-pointer"
            >
              Go
            </button>
          </div>
        </div>
      </div>

      {/* Bookmarks Bar */}
      <div className="h-8 bg-[#18181b]/70 border-b border-white/5 flex items-center gap-1.5 px-3 overflow-x-auto custom-scrollbar shrink-0">
        <span className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold mr-1">
          Quick:
        </span>
        {QUICK_BOOKMARKS.map((bm) => (
          <button
            key={bm.name}
            onClick={() => navigateTo(bm.url)}
            className="px-2.5 py-0.5 rounded-full text-[11px] text-slate-400 hover:text-slate-100 hover:bg-white/10 border border-white/5 hover:border-white/15 transition-all shrink-0 cursor-pointer"
          >
            {bm.name}
          </button>
        ))}
      </div>

      {/* Loading Progress Bar */}
      {isLoading && (
        <div className="w-full h-[2px] bg-white/5 overflow-hidden shrink-0">
          <div className="h-full bg-gradient-to-r from-blue-500 via-sky-400 to-indigo-500 animate-pulse w-full" />
        </div>
      )}

      {/* Webview Content */}
      <div className="flex-1 w-full h-full relative bg-white overflow-hidden">
        <webview
          ref={webviewRef}
          src={initialUrl}
          partition="persist:natively_stealth_browser"
          useragent={chromeUserAgent}
          className="w-full h-full border-0"
          allowpopups={true}
          webpreferences="contextIsolation=no, nodeIntegration=no, webSecurity=yes, plugins=yes"
        />
      </div>
    </div>
  );
}
