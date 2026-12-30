import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, RotateCw, Home, ShieldCheck, Star, Download, History, Settings, Search, Plus, X, Globe, LockKeyhole, Bookmark, Trash2, Clock3 } from "lucide-react";

type BrowserState = { url: string; title: string; loading: boolean; canGoBack: boolean; canGoForward: boolean };
type Tab = { id: number; title: string; url: string; active: boolean };
type BookmarkItem = { id: number; title: string; url: string };
type HistoryItem = { title: string; url: string; visitedAt: number };
type DownloadItem = { id: number; filename: string; path: string; url: string; state: string; received: number; total: number };
type Panel = "bookmarks" | "history" | "downloads" | "settings" | null;
const HOME = "https://www.google.com";

export default function App() {
  const [state, setState] = useState<BrowserState>({ url: HOME, title: "Google", loading: true, canGoBack: false, canGoForward: false });
  const [address, setAddress] = useState(HOME);
  const [tabs, setTabs] = useState<Tab[]>([]);
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>([]);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [downloads, setDownloads] = useState<DownloadItem[]>([]);
  const [panel, setPanel] = useState<Panel>(null);
  const [notice, setNotice] = useState("");
  const addressRef = useRef<HTMLInputElement>(null);
  const chromeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey)) return;
      const key = event.key.toLowerCase();
      if (key === "l") { event.preventDefault(); addressRef.current?.focus(); }
      if (key === "t") { event.preventDefault(); void window.browzer.newTab(); }
      if (key === "w" && tabs.length) { event.preventDefault(); const active = tabs.find(tab => tab.active); if (active) void window.browzer.closeTab(active.id); }
      if (key === "f") { event.preventDefault(); const query = window.prompt("Find in page"); if (query) void window.browzer.find(query); else void window.browzer.stopFind(); }
      if (key === "+" || key === "=") { event.preventDefault(); void window.browzer.getZoom().then(value => window.browzer.zoom(value + 0.1)); }
      if (key === "-") { event.preventDefault(); void window.browzer.getZoom().then(value => window.browzer.zoom(value - 0.1)); }
      if (key === "0") { event.preventDefault(); void window.browzer.zoom(1); }
      if (event.shiftKey && key === "i") { event.preventDefault(); void window.browzer.devtools(); }
      if (key === "p") { event.preventDefault(); void window.browzer.print(); }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [tabs]);

  useEffect(() => {
    const stopState = window.browzer.onState(next => { setState(next); setAddress(next.url || ""); });
    const stopTabs = window.browzer.onTabs(setTabs);
    const stopDownloads = window.browzer.onDownloads(setDownloads);
    const stopError = window.browzer.onError(message => setNotice(`Unable to load page: ${message}`));
    void window.browzer.listBookmarks().then(setBookmarks);
    void window.browzer.listHistory().then(setHistory);
    void window.browzer.listDownloads().then(setDownloads);
    return () => { stopState(); stopTabs(); stopDownloads(); stopError(); };
  }, []);

  const updateBounds = useCallback(() => {
    const el = chromeRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    window.browzer.setBounds({ x: 0, y: Math.round(rect.bottom), width: window.innerWidth, height: Math.max(100, window.innerHeight - rect.bottom - 22) });
  }, []);
  useEffect(() => {
    updateBounds();
    const observer = new ResizeObserver(updateBounds);
    if (chromeRef.current) observer.observe(chromeRef.current);
    window.addEventListener("resize", updateBounds);
    return () => { observer.disconnect(); window.removeEventListener("resize", updateBounds); };
  }, [updateBounds, panel]);

  const navigate = (value = address) => {
    const target = value.trim();
    if (!target) return;
    setNotice(""); setPanel(null);
    void window.browzer.navigate(target);
    addressRef.current?.blur();
  };
  const current = tabs.find(tab => tab.active);
  const isBookmarked = bookmarks.some(item => item.url === state.url);
  const toggleBookmark = async () => {
    if (!state.url.startsWith("http")) return;
    if (isBookmarked) {
      const item = bookmarks.find(b => b.url === state.url);
      if (item) await window.browzer.removeBookmark(item.id);
      setBookmarks(await window.browzer.listBookmarks());
    } else {
      await window.browzer.addBookmark({ title: state.title || state.url, url: state.url });
      setBookmarks(await window.browzer.listBookmarks());
      setNotice("Bookmark saved.");
    }
  };
  const openPanel = async (next: Panel) => {
    const value = panel === next ? null : next;
    setPanel(value);
    if (value === "bookmarks") setBookmarks(await window.browzer.listBookmarks());
    if (value === "history") setHistory(await window.browzer.listHistory());
    if (value === "downloads") setDownloads(await window.browzer.listDownloads());
  };

  return <div className="app-shell">
    <header className="browser-chrome" ref={chromeRef}>
      <div className="title-row">
        <div className="brand"><div className="brand-mark"><Globe size={17}/></div><span>Browzer</span></div>
        <div className="window-caption">Browse Beyond Limits</div>
        <div className="title-actions"><span className="secure-label"><ShieldCheck size={13}/> Protected browsing</span></div>
      </div>
      <div className="tabs-row">
        <div className="tabs">
          {tabs.map(tab => <button key={tab.id} className={`tab ${tab.active ? "active" : ""}`} onClick={() => void window.browzer.activateTab(tab.id)} title={tab.title}>
            <Globe size={13}/><span>{tab.title}</span><i onClick={event => { event.stopPropagation(); void window.browzer.closeTab(tab.id); }}><X size={13}/></i>
          </button>)}
          <button className="icon-button add-tab" onClick={() => void window.browzer.newTab()} aria-label="New tab"><Plus size={16}/></button>
        </div>
      </div>
      <div className="toolbar">
        <div className="nav-actions">
          <button className="icon-button" onClick={() => void window.browzer.back()} disabled={!state.canGoBack} title="Back"><ArrowLeft size={17}/></button>
          <button className="icon-button" onClick={() => void window.browzer.forward()} disabled={!state.canGoForward} title="Forward"><ArrowRight size={17}/></button>
          <button className="icon-button" onClick={() => void window.browzer.reload()} title="Reload"><RotateCw size={16}/></button>
          <button className="icon-button" onClick={() => void window.browzer.home()} title="Home"><Home size={16}/></button>
        </div>
        <form className="address-box" onSubmit={event => { event.preventDefault(); navigate(); }}>
          <LockKeyhole size={14} className="address-lock"/>
          <input ref={addressRef} value={address} onChange={event => setAddress(event.target.value)} onFocus={event => event.currentTarget.select()} spellCheck={false} aria-label="Address and search" placeholder="Search or enter address"/>
          <button type="submit" aria-label="Search"><Search size={16}/></button>
        </form>
        <div className="toolbar-actions">
          <button className={`icon-button ${isBookmarked ? "selected" : ""}`} onClick={() => void toggleBookmark()} title="Save bookmark"><Star size={16} fill={isBookmarked ? "currentColor" : "none"}/></button>
          <button className={`icon-button ${panel === "bookmarks" ? "selected" : ""}`} onClick={() => void openPanel("bookmarks")} title="Bookmarks"><Bookmark size={16}/></button>
          <button className={`icon-button ${panel === "downloads" ? "selected" : ""}`} onClick={() => void openPanel("downloads")} title="Downloads"><Download size={16}/></button>
          <button className={`icon-button ${panel === "history" ? "selected" : ""}`} onClick={() => void openPanel("history")} title="History"><History size={16}/></button>
          <button className={`icon-button ${panel === "settings" ? "selected" : ""}`} onClick={() => void openPanel("settings")} title="Settings"><Settings size={16}/></button>
        </div>
      </div>
    </header>
    {notice && <div className="notice" role="status">{notice}<button onClick={() => setNotice("")}><X size={14}/></button></div>}
    {panel && <aside className="side-panel">
      <div className="panel-heading">
        <strong>{panel === "bookmarks" ? "Bookmarks" : panel === "history" ? "Browsing history" : panel === "downloads" ? "Downloads" : "Privacy & settings"}</strong>
        <button className="icon-button" onClick={() => setPanel(null)}><X size={15}/></button>
      </div>
      {panel === "bookmarks" && <div className="panel-list">{bookmarks.length === 0 && <p className="empty">Your saved bookmarks will appear here.</p>}
        {bookmarks.map(item => <div className="panel-item" key={item.id}><button className="item-open" onClick={() => navigate(item.url)}><Bookmark size={14}/><span><b>{item.title}</b><small>{item.url}</small></span></button><button className="item-remove" onClick={async () => { await window.browzer.removeBookmark(item.id); setBookmarks(await window.browzer.listBookmarks()); }}><Trash2 size={14}/></button></div>)}
      </div>}
      {panel === "history" && <><div className="panel-list">{history.length === 0 && <p className="empty">No browsing history yet.</p>}
        {history.map((item, index) => <button className="history-item" key={index} onClick={() => navigate(item.url)}><Clock3 size={14}/><span><b>{item.title}</b><small>{new Date(item.visitedAt).toLocaleString()} · {item.url}</small></span></button>)}
      </div><button className="panel-danger" onClick={async () => { await window.browzer.clearHistory(); setHistory([]); }}>Clear history</button></>}
      {panel === "downloads" && <div className="panel-list">{downloads.length === 0 && <p className="empty">Downloads will appear here when a website provides a file.</p>}
        {downloads.map(item => <div className="panel-item" key={item.id}><button className="item-open" onClick={() => item.state === "completed" && void window.browzer.openDownload(item.id)}><Download size={14}/><span><b>{item.filename}</b><small>{item.state} · {item.total ? Math.round(item.received / item.total * 100) + "%" : "Preparing"}</small></span></button>{(item.state === "progressing" || item.state === "paused") && <><button className="item-remove" title={item.state === "paused" ? "Resume download" : "Pause download"} onClick={() => void window.browzer.downloadAction(item.id, item.state === "paused" ? "resume" : "pause")}>{item.state === "paused" ? "Resume" : "Pause"}</button><button className="item-remove" title="Cancel download" onClick={() => void window.browzer.downloadAction(item.id, "cancel")}>Cancel</button></>}</div>)}
      </div>}
      {panel === "settings" && <div className="settings-content">
        <p>Site permissions are denied by default. Web content runs in an isolated Chromium process.</p>
        <button className="settings-action" onClick={() => { const query = window.prompt("Find in page"); if (query) void window.browzer.find(query); else void window.browzer.stopFind(); }}>Find in page · Ctrl+F</button>
        <button className="settings-action" onClick={() => void window.browzer.getZoom().then(value => window.browzer.zoom(value + 0.1))}>Zoom in · Ctrl++</button>
        <button className="settings-action" onClick={() => void window.browzer.getZoom().then(value => window.browzer.zoom(value - 0.1))}>Zoom out · Ctrl+-</button>
        <button className="settings-action" onClick={() => void window.browzer.zoom(1)}>Reset zoom · Ctrl+0</button>
        <button className="settings-action" onClick={() => void window.browzer.duplicateTab()}>Duplicate current tab</button>
        <button className="settings-action" onClick={() => void window.browzer.savePage().then(ok => setNotice(ok ? "Page saved." : "Save cancelled."))}>Save page as HTML</button>
        <button className="settings-action" onClick={() => void window.browzer.print()}>Print page · Ctrl+P</button>
        <button className="settings-action" onClick={() => void window.browzer.devtools()}>Developer tools · Ctrl+Shift+I</button>
        <button className="settings-action" onClick={() => void window.browzer.fullscreen()}>Toggle fullscreen</button>
        <button className="settings-action" onClick={() => void window.browzer.mute(true)}>Mute current tab</button>
        <button className="settings-action" onClick={async () => { await window.browzer.clearData(); setNotice("Cookies, site storage and cache cleared."); setPanel(null); }}>Clear cookies, site storage & cache</button>
        <button className="panel-danger" onClick={async () => { await window.browzer.clearHistory(); setHistory([]); setNotice("Browsing history cleared."); }}>Clear browsing history</button>
        <small>Downloads and bookmarks are kept when browsing data is cleared.</small>
      </div>}
    </aside>}
    <main className="page-area" aria-label="Web page viewport"/>
    <footer className="status-bar"><span>{state.loading ? "Loading page…" : "Ready"}{current ? ` · ${current.title}` : ""}</span><span>{state.url.startsWith("https:") ? "HTTPS connection" : "Web content"}</span></footer>
  </div>;
}