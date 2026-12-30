import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, RotateCw, Home, ShieldCheck, Star, Download, History, Settings, Search, Plus, X, Globe, LockKeyhole } from "lucide-react";

type BrowserState = { url: string; title: string; loading: boolean; canGoBack: boolean; canGoForward: boolean };
type Tab = { id: number; title: string; url: string };

const HOME = "https://www.google.com";

export default function App() {
  const [state, setState] = useState<BrowserState>({ url: HOME, title: "Google", loading: true, canGoBack: false, canGoForward: false });
  const [address, setAddress] = useState(HOME);
  const [tabs, setTabs] = useState<Tab[]>([{ id: 1, title: "New tab", url: HOME }]);
  const [activeTab, setActiveTab] = useState(1);
  const [showSettings, setShowSettings] = useState(false);
  const [notice, setNotice] = useState("");
  const addressRef = useRef<HTMLInputElement>(null);
  const chromeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stopState = window.browzer.onState(next => {
      setState(next);
      setAddress(next.url || "");
      setTabs(current => current.map(tab => tab.id === activeTab ? { ...tab, title: next.title || "Loading…", url: next.url || HOME } : tab));
    });
    const stopError = window.browzer.onError(message => setNotice(`Unable to load page: ${message}`));
    return () => { stopState(); stopError(); };
  }, [activeTab]);

  const updateBounds = useCallback(() => {
    const el = chromeRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    window.browzer.setBounds({ x: 0, y: Math.round(rect.bottom), width: window.innerWidth, height: Math.max(100, window.innerHeight - rect.bottom) });
  }, []);

  useEffect(() => {
    updateBounds();
    const observer = new ResizeObserver(updateBounds);
    if (chromeRef.current) observer.observe(chromeRef.current);
    window.addEventListener("resize", updateBounds);
    return () => { observer.disconnect(); window.removeEventListener("resize", updateBounds); };
  }, [updateBounds]);

  const navigate = (value = address) => {
    const target = value.trim();
    if (!target) return;
    setNotice("");
    void window.browzer.navigate(target);
    addressRef.current?.blur();
  };
  const newTab = () => {
    const id = Date.now();
    setTabs(current => [...current, { id, title: "New tab", url: HOME }]);
    setActiveTab(id);
    void window.browzer.home();
  };
  const closeTab = (id: number) => {
    if (tabs.length === 1) { setTabs([{ id: 1, title: "New tab", url: HOME }]); setActiveTab(1); void window.browzer.home(); return; }
    const next = tabs.filter(tab => tab.id !== id);
    setTabs(next);
    if (activeTab === id) setActiveTab(next[next.length - 1].id);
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
          {tabs.map(tab => <button key={tab.id} className={`tab ${activeTab === tab.id ? "active" : ""}`} onClick={() => setActiveTab(tab.id)} title={tab.title}>
            <Globe size={13}/><span>{tab.title}</span><i onClick={event => { event.stopPropagation(); closeTab(tab.id); }}><X size={13}/></i>
          </button>)}
          <button className="icon-button add-tab" onClick={newTab} aria-label="New tab"><Plus size={16}/></button>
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
          <button className="icon-button" onClick={() => setNotice("Bookmarks are coming in the next milestone.")} title="Bookmarks"><Star size={16}/></button>
          <button className="icon-button" onClick={() => setNotice("Downloads are coming in the next milestone.")} title="Downloads"><Download size={16}/></button>
          <button className="icon-button" onClick={() => setNotice("History management is coming in the next milestone.")} title="History"><History size={16}/></button>
          <button className="icon-button" onClick={() => setShowSettings(value => !value)} title="Settings"><Settings size={16}/></button>
        </div>
      </div>
    </header>
    {notice && <div className="notice" role="status">{notice}<button onClick={() => setNotice("")}><X size={14}/></button></div>}
    {showSettings && <section className="settings-popover">
      <div className="settings-heading"><strong>Privacy & settings</strong><button className="icon-button" onClick={() => setShowSettings(false)}><X size={15}/></button></div>
      <p>Your browsing data is stored locally in this desktop profile.</p>
      <button className="settings-action" onClick={async () => { await window.browzer.clearData(); setNotice("Cookies, site storage and cache cleared."); setShowSettings(false); }}>Clear browsing data</button>
      <small>Private browsing and sync are not available in this early build.</small>
    </section>}
    <main className="page-area" aria-label="Web page viewport"/>
    <footer className="status-bar"><span>{state.loading ? "Loading page…" : "Ready"}</span><span>{state.url.startsWith("https:") ? "HTTPS connection" : "Web content"}</span></footer>
  </div>;
}