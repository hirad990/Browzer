import { app, BrowserWindow, WebContentsView, ipcMain, session, shell } from "electron";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isDev = !app.isPackaged;
let win: BrowserWindow | null = null;
let page: WebContentsView | null = null;
let pageBounds = { x: 0, y: 112, width: 1200, height: 700 };

function normalizeAddress(input: string): string {
  const value = input.trim();
  if (!value) return "https://www.google.com";
  if (/^(javascript|data|file|vbscript):/i.test(value)) return "https://www.google.com";
  if (/^https?:\/\//i.test(value)) return value;
  if (/^[\w.-]+\.[a-z]{2,}([/:?#].*)?$/i.test(value)) return `https://${value}`;
  return `https://www.google.com/search?q=${encodeURIComponent(value)}`;
}

function sendState() {
  if (!win || !page || page.webContents.isDestroyed()) return;
  win.webContents.send("browser:state", {
    url: page.webContents.getURL(),
    title: page.webContents.getTitle(),
    loading: page.webContents.isLoading(),
    canGoBack: page.webContents.navigationHistory.canGoBack(),
    canGoForward: page.webContents.navigationHistory.canGoForward()
  });
}

function setPageBounds(bounds: { x: number; y: number; width: number; height: number }) {
  pageBounds = bounds;
  if (page) page.setBounds(bounds);
}

function createWindow() {
  win = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 900,
    minHeight: 620,
    backgroundColor: "#0b0d12",
    title: "Browzer",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  page = new WebContentsView({
    webPreferences: {
      partition: "persist:browzer",
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  win.contentView.addChildView(page);
  page.setBounds(pageBounds);

  const wc = page.webContents;
  wc.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) void wc.loadURL(url);
    else void shell.openExternal(url);
    return { action: "deny" };
  });
  wc.on("will-navigate", (event, url) => {
    if (!/^https?:\/\//i.test(url)) event.preventDefault();
  });
  wc.on("did-navigate", sendState);
  wc.on("did-navigate-in-page", sendState);
  wc.on("did-start-loading", sendState);
  wc.on("did-stop-loading", sendState);
  wc.on("page-title-updated", sendState);
  wc.on("did-fail-load", (_event, code, description, _url, isMainFrame) => {
    if (isMainFrame && code !== -3 && win) {
      win.webContents.send("browser:error", description);
    }
  });

  if (isDev) void win.loadURL("http://127.0.0.1:5173");
  else void win.loadFile(path.join(__dirname, "../dist/index.html"));

  void wc.loadURL("https://www.google.com");
  win.on("resize", () => {
    if (!win) return;
    const [width, height] = win.getContentSize();
    setPageBounds({ x: 0, y: 112, width, height: Math.max(100, height - 112) });
  });
  win.on("closed", () => {
    page?.webContents.close();
    page = null;
    win = null;
  });
}

ipcMain.handle("browser:navigate", (_event, address: string) => {
  if (!page || typeof address !== "string") return;
  return page.webContents.loadURL(normalizeAddress(address));
});
ipcMain.handle("browser:back", () => page?.webContents.navigationHistory.goBack());
ipcMain.handle("browser:forward", () => page?.webContents.navigationHistory.goForward());
ipcMain.handle("browser:reload", () => page?.webContents.reload());
ipcMain.handle("browser:home", () => page?.webContents.loadURL("https://www.google.com"));
ipcMain.handle("browser:bounds", (_event, bounds) => {
  if (!bounds || !["x", "y", "width", "height"].every(k => Number.isFinite(bounds[k]))) return;
  setPageBounds({ x: Math.max(0, bounds.x), y: Math.max(0, bounds.y), width: Math.max(100, bounds.width), height: Math.max(100, bounds.height) });
});
ipcMain.handle("browser:open-external", (_event, url: string) => {
  if (typeof url === "string" && /^https?:\/\//i.test(url)) return shell.openExternal(url);
});
ipcMain.handle("browser:clear-data", async () => {
  await session.fromPartition("persist:browzer").clearStorageData();
  await session.fromPartition("persist:browzer").clearCache();
  return true;
});

app.whenReady().then(() => {
  session.fromPartition("persist:browzer").setPermissionRequestHandler((_wc, _permission, callback) => callback(false));
  createWindow();
  app.on("activate", () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });