import { app, BrowserWindow, WebContentsView, ipcMain, session, shell, dialog } from "electron";
import path from "node:path";
import fs from "node:fs/promises";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isDev = !app.isPackaged;
let win: BrowserWindow | null = null;
let activeTabId = 1;
let nextTabId = 2;
let chromeHeight = 112;
type TabEntry = { id: number; view: WebContentsView };
const tabs = new Map<number, TabEntry>();
type Bookmark = { id: number; title: string; url: string; createdAt: number };
type HistoryEntry = { title: string; url: string; visitedAt: number };
type DownloadEntry = { id: number; filename: string; path: string; url: string; state: string; received: number; total: number };
const bookmarks: Bookmark[] = [];
const historyItems: HistoryEntry[] = [];
const downloads: DownloadEntry[] = [];
const activeDownloads = new Map<number, { pause: () => void; resume: () => void; cancel: () => void }>();
let dataFile = "";

function normalizeAddress(input: string): string {
  const value = input.trim();
  if (!value || /^(javascript|data|file|vbscript):/i.test(value)) return "https://www.google.com";
  if (/^https?:\/\//i.test(value)) return value;
  if (/^[\w.-]+\.[a-z]{2,}([/:?#].*)?$/i.test(value)) return `https://${value}`;
  return `https://www.google.com/search?q=${encodeURIComponent(value)}`;
}
async function persist() {
  if (!dataFile) return;
  await fs.writeFile(dataFile, JSON.stringify({ bookmarks, history: historyItems.slice(-5000) }, null, 2), "utf8");
}
async function loadData() {
  dataFile = path.join(app.getPath("userData"), "browser-data.json");
  try {
    const parsed = JSON.parse(await fs.readFile(dataFile, "utf8"));
    bookmarks.push(...(Array.isArray(parsed.bookmarks) ? parsed.bookmarks : []));
    historyItems.push(...(Array.isArray(parsed.history) ? parsed.history : []));
  } catch { /* first launch */ }
}
function currentView() { return tabs.get(activeTabId)?.view ?? null; }
function publishTabs() {
  if (!win || win.isDestroyed()) return;
  win.webContents.send("browser:tabs", [...tabs.entries()].map(([id, entry]) => ({
    id, title: entry.view.webContents.getTitle() || "New tab",
    url: entry.view.webContents.getURL() || "https://www.google.com",
    active: id === activeTabId
  })));
}
function sendState() {
  const view = currentView();
  if (!win || !view || view.webContents.isDestroyed()) return;
  const wc = view.webContents;
  win.webContents.send("browser:state", {
    url: wc.getURL(), title: wc.getTitle(), loading: wc.isLoading(),
    canGoBack: wc.navigationHistory.canGoBack(),
    canGoForward: wc.navigationHistory.canGoForward()
  });
  publishTabs();
}
function updateBounds() {
  if (!win) return;
  const [width, height] = win.getContentSize();
  for (const { view } of tabs.values()) {
    view.setBounds({ x: 0, y: chromeHeight, width, height: Math.max(100, height - chromeHeight - 22) });
  }
}
function createTab(url = "https://www.google.com", activate = true) {
  if (!win) return null;
  const id = nextTabId++;
  const view = new WebContentsView({ webPreferences: {
    partition: "persist:browzer", contextIsolation: true, nodeIntegration: false,
    sandbox: true, webSecurity: true, allowRunningInsecureContent: false
  }});
  tabs.set(id, { id, view });
  win.contentView.addChildView(view);
  if (activate) {
    for (const [otherId, entry] of tabs) entry.view.setVisible(otherId === id);
    activeTabId = id;
  } else view.setVisible(false);
  const wc = view.webContents;
  wc.setWindowOpenHandler(({ url: target }) => {
    if (/^https?:\/\//i.test(target)) createTab(target, true);
    else void shell.openExternal(target);
    return { action: "deny" };
  });
  wc.on("will-navigate", (event, target) => {
    if (!/^https?:\/\//i.test(target)) event.preventDefault();
  });
  const record = () => {
    if (wc.getURL().startsWith("http")) {
      historyItems.push({ title: wc.getTitle() || wc.getURL(), url: wc.getURL(), visitedAt: Date.now() });
      void persist();
    }
    if (tabs.get(activeTabId)?.view === view) sendState();
    else publishTabs();
  };
  wc.on("did-navigate", record);
  wc.on("did-navigate-in-page", () => { if (tabs.get(activeTabId)?.view === view) sendState(); });
  wc.on("did-start-loading", () => { if (tabs.get(activeTabId)?.view === view) sendState(); });
  wc.on("did-stop-loading", () => { if (tabs.get(activeTabId)?.view === view) sendState(); });
  wc.on("page-title-updated", () => publishTabs());
  wc.on("did-fail-load", (_event, code, description, _url, isMainFrame) => {
    if (isMainFrame && code !== -3 && win) win.webContents.send("browser:error", description);
  });
  updateBounds();
  void wc.loadURL(normalizeAddress(url));
  publishTabs();
  sendState();
  return id;
}
function activateTab(id: number) {
  if (!tabs.has(id)) return;
  activeTabId = id;
  for (const [tabId, entry] of tabs) entry.view.setVisible(tabId === id);
  sendState();
}
function closeTab(id: number) {
  const entry = tabs.get(id);
  if (!entry) return;
  win?.contentView.removeChildView(entry.view);
  entry.view.webContents.close();
  tabs.delete(id);
  if (tabs.size === 0) createTab();
  else if (activeTabId === id) activateTab([...tabs.keys()].at(-1)!);
  publishTabs();
}
function createWindow() {
  win = new BrowserWindow({
    width: 1440, height: 920, minWidth: 900, minHeight: 620,
    backgroundColor: "#0b0d12", title: "Browzer",
    webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  if (isDev) void win.loadURL("http://127.0.0.1:5173");
  else void win.loadFile(path.join(__dirname, "../dist/index.html"));
  createTab();
  win.on("resize", updateBounds);
  win.on("closed", () => {
    for (const { view } of tabs.values()) view.webContents.close();
    tabs.clear(); win = null;
  });
}
ipcMain.handle("browser:navigate", (_event, address: string) => currentView()?.webContents.loadURL(normalizeAddress(address)));
ipcMain.handle("browser:back", () => currentView()?.webContents.navigationHistory.goBack());
ipcMain.handle("browser:forward", () => currentView()?.webContents.navigationHistory.goForward());
ipcMain.handle("browser:reload", () => currentView()?.webContents.reload());
ipcMain.handle("browser:home", () => currentView()?.webContents.loadURL("https://www.google.com"));
ipcMain.handle("browser:find", (_event, text: string) => { if (typeof text !== "string" || !text.trim()) { currentView()?.webContents.stopFindInPage("clearSelection"); return; } currentView()?.webContents.findInPage(text.slice(0, 200)); });
ipcMain.handle("browser:find-stop", () => currentView()?.webContents.stopFindInPage("clearSelection"));
ipcMain.handle("browser:zoom", (_event, factor: number) => { if (!Number.isFinite(factor)) return; const wc = currentView()?.webContents; if (wc) wc.setZoomFactor(Math.max(0.5, Math.min(2, factor))); });
ipcMain.handle("browser:zoom-get", () => currentView()?.webContents.getZoomFactor() ?? 1);
ipcMain.handle("browser:devtools", () => currentView()?.webContents.toggleDevTools());
ipcMain.handle("browser:print", () => currentView()?.webContents.print({ printBackground: true }));
ipcMain.handle("browser:mute", (_event, muted: boolean) => currentView()?.webContents.setAudioMuted(Boolean(muted)));
ipcMain.handle("browser:duplicate", () => { const wc = currentView()?.webContents; return createTab(wc?.getURL() || "https://www.google.com"); });
ipcMain.handle("browser:save-page", async () => { const wc = currentView()?.webContents; if (!wc || !win) return false; const result = await dialog.showSaveDialog(win, { defaultPath: (wc.getTitle() || "page").replace(/[\\/:*?"<>|]/g, "_") + ".html", filters: [{ name: "Web page", extensions: ["html"] }] }); if (result.canceled || !result.filePath) return false; await wc.savePage(result.filePath, "HTMLComplete"); return true; });
ipcMain.handle("browser:fullscreen", () => { if (win) win.setFullScreen(!win.isFullScreen()); return win?.isFullScreen() ?? false; });
ipcMain.handle("browser:bounds", (_event, bounds) => {
  if (!bounds || !["x", "y", "width", "height"].every(k => Number.isFinite(bounds[k]))) return;
  chromeHeight = Math.max(70, Math.min(240, bounds.y));
  updateBounds();
});
ipcMain.handle("browser:new-tab", (_event, url?: string) => createTab(url || "https://www.google.com"));
ipcMain.handle("browser:activate-tab", (_event, id: number) => activateTab(id));
ipcMain.handle("browser:close-tab", (_event, id: number) => closeTab(id));
ipcMain.handle("browser:bookmarks:list", () => [...bookmarks]);
ipcMain.handle("browser:bookmarks:add", async (_event, item: { title: string; url: string }) => {
  if (!item || typeof item.url !== "string" || !/^https?:\/\//i.test(item.url)) return false;
  if (bookmarks.some(b => b.url === item.url)) return true;
  bookmarks.push({ id: Date.now(), title: String(item.title || item.url).slice(0, 300), url: item.url, createdAt: Date.now() });
  await persist(); return true;
});
ipcMain.handle("browser:bookmarks:remove", async (_event, id: number) => {
  const index = bookmarks.findIndex(b => b.id === id);
  if (index >= 0) bookmarks.splice(index, 1);
  await persist(); return true;
});
ipcMain.handle("browser:history:list", () => [...historyItems].reverse().slice(0, 500));
ipcMain.handle("browser:history:clear", async () => { historyItems.splice(0); await persist(); return true; });
ipcMain.handle("browser:downloads:list", () => [...downloads].reverse());
ipcMain.handle("browser:downloads:action", (_event, id: number, action: string) => {
  if (!Number.isSafeInteger(id) || !["pause", "resume", "cancel"].includes(action)) return false;
  const download = activeDownloads.get(id);
  if (!download) return false;
  if (action === "pause") download.pause();
  else if (action === "resume") download.resume();
  else { download.cancel(); activeDownloads.delete(id); }
  return true;
});
ipcMain.handle("browser:downloads:open", (_event, id: number) => {
  const item = downloads.find(d => d.id === id);
  if (item?.path) return shell.openPath(item.path);
});
ipcMain.handle("browser:clear-data", async () => {
  await session.fromPartition("persist:browzer").clearStorageData();
  await session.fromPartition("persist:browzer").clearCache();
  return true;
});
app.whenReady().then(async () => {
  await loadData();
  const profile = session.fromPartition("persist:browzer");
  profile.setPermissionRequestHandler((_wc, _permission, callback) => callback(false));
  profile.setPermissionCheckHandler(() => false);
  profile.on("will-download", (_event, item) => {
    const id = Date.now();
    const filePath = path.join(app.getPath("downloads"), item.getFilename());
    const entry: DownloadEntry = { id, filename: item.getFilename(), path: filePath, url: item.getURL(), state: "progressing", received: 0, total: item.getTotalBytes() };
    downloads.push(entry);
    activeDownloads.set(id, { pause: () => item.pause(), resume: () => item.resume(), cancel: () => item.cancel() });
    item.setSavePath(filePath);
    item.on("updated", () => {
      entry.received = item.getReceivedBytes();
      entry.total = item.getTotalBytes();
      entry.state = item.isPaused() ? "paused" : "progressing";
      win?.webContents.send("browser:downloads", [...downloads].reverse());
    });
    item.once("done", (_event, state) => {
      activeDownloads.delete(id);
      entry.state = state;
      win?.webContents.send("browser:downloads", [...downloads].reverse());
    });
    win?.webContents.send("browser:downloads", [...downloads].reverse());
  });
  createWindow();
  app.on("activate", () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });