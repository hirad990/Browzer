import { contextBridge, ipcRenderer } from "electron";
export interface BrowserState { url: string; title: string; loading: boolean; canGoBack: boolean; canGoForward: boolean }
export interface BrowserTab { id: number; title: string; url: string; active: boolean }
export interface Bookmark { id: number; title: string; url: string; createdAt: number }
export interface DownloadEntry { id: number; filename: string; path: string; url: string; state: string; received: number; total: number }
contextBridge.exposeInMainWorld("browzer", {
  navigate: (address: string) => ipcRenderer.invoke("browser:navigate", address),
  back: () => ipcRenderer.invoke("browser:back"), forward: () => ipcRenderer.invoke("browser:forward"),
  reload: () => ipcRenderer.invoke("browser:reload"), home: () => ipcRenderer.invoke("browser:home"),
  find: (text: string) => ipcRenderer.invoke("browser:find", text),
  stopFind: () => ipcRenderer.invoke("browser:find-stop"),
  zoom: (factor: number) => ipcRenderer.invoke("browser:zoom", factor),
  getZoom: (): Promise<number> => ipcRenderer.invoke("browser:zoom-get"),
  devtools: () => ipcRenderer.invoke("browser:devtools"),
  print: () => ipcRenderer.invoke("browser:print"),
  mute: (muted: boolean) => ipcRenderer.invoke("browser:mute", muted),
  duplicateTab: () => ipcRenderer.invoke("browser:duplicate"),
  savePage: () => ipcRenderer.invoke("browser:save-page"),
  fullscreen: () => ipcRenderer.invoke("browser:fullscreen"),
  setBounds: (bounds: { x: number; y: number; width: number; height: number }) => ipcRenderer.invoke("browser:bounds", bounds),
  newTab: (url?: string) => ipcRenderer.invoke("browser:new-tab", url),
  activateTab: (id: number) => ipcRenderer.invoke("browser:activate-tab", id),
  closeTab: (id: number) => ipcRenderer.invoke("browser:close-tab", id),
  listBookmarks: (): Promise<Bookmark[]> => ipcRenderer.invoke("browser:bookmarks:list"),
  addBookmark: (item: { title: string; url: string }) => ipcRenderer.invoke("browser:bookmarks:add", item),
  removeBookmark: (id: number) => ipcRenderer.invoke("browser:bookmarks:remove", id),
  listHistory: (): Promise<BrowserTab[]> => ipcRenderer.invoke("browser:history:list"),
  clearHistory: () => ipcRenderer.invoke("browser:history:clear"),
  listDownloads: (): Promise<DownloadEntry[]> => ipcRenderer.invoke("browser:downloads:list"),
  openDownload: (id: number) => ipcRenderer.invoke("browser:downloads:open", id),
  downloadAction: (id: number, action: "pause" | "resume" | "cancel") => ipcRenderer.invoke("browser:downloads:action", id, action),
  clearData: () => ipcRenderer.invoke("browser:clear-data"),
  onState: (callback: (state: BrowserState) => void) => { const listener = (_: Electron.IpcRendererEvent, value: BrowserState) => callback(value); ipcRenderer.on("browser:state", listener); return () => ipcRenderer.removeListener("browser:state", listener); },
  onTabs: (callback: (tabs: BrowserTab[]) => void) => { const listener = (_: Electron.IpcRendererEvent, value: BrowserTab[]) => callback(value); ipcRenderer.on("browser:tabs", listener); return () => ipcRenderer.removeListener("browser:tabs", listener); },
  onDownloads: (callback: (items: DownloadEntry[]) => void) => { const listener = (_: Electron.IpcRendererEvent, value: DownloadEntry[]) => callback(value); ipcRenderer.on("browser:downloads", listener); return () => ipcRenderer.removeListener("browser:downloads", listener); },
  onError: (callback: (message: string) => void) => { const listener = (_: Electron.IpcRendererEvent, value: string) => callback(value); ipcRenderer.on("browser:error", listener); return () => ipcRenderer.removeListener("browser:error", listener); }
});
declare global {
  interface Window { browzer: {
    navigate(address: string): Promise<void>; back(): Promise<void>; forward(): Promise<void>; reload(): Promise<void>; home(): Promise<void>;
    setBounds(bounds: { x: number; y: number; width: number; height: number }): Promise<void>;
    newTab(url?: string): Promise<number>; activateTab(id: number): Promise<void>; closeTab(id: number): Promise<void>;
    listBookmarks(): Promise<Bookmark[]>; addBookmark(item: { title: string; url: string }): Promise<boolean>; removeBookmark(id: number): Promise<boolean>;
    listHistory(): Promise<any[]>; clearHistory(): Promise<boolean>; listDownloads(): Promise<DownloadEntry[]>; openDownload(id: number): Promise<void>; downloadAction(id: number, action: "pause" | "resume" | "cancel"): Promise<boolean>;
    clearData(): Promise<boolean>;
    onState(callback: (state: BrowserState) => void): () => void; onTabs(callback: (tabs: BrowserTab[]) => void): () => void;
    onDownloads(callback: (items: DownloadEntry[]) => void): () => void; onError(callback: (message: string) => void): () => void;
  } }
}