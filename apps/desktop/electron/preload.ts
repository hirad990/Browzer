import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("browzer", {
  navigate: (address: string) => ipcRenderer.invoke("browser:navigate", address),
  back: () => ipcRenderer.invoke("browser:back"),
  forward: () => ipcRenderer.invoke("browser:forward"),
  reload: () => ipcRenderer.invoke("browser:reload"),
  home: () => ipcRenderer.invoke("browser:home"),
  setBounds: (bounds: { x: number; y: number; width: number; height: number }) => ipcRenderer.invoke("browser:bounds", bounds),
  clearData: () => ipcRenderer.invoke("browser:clear-data"),
  onState: (callback: (state: BrowserState) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, state: BrowserState) => callback(state);
    ipcRenderer.on("browser:state", listener);
    return () => ipcRenderer.removeListener("browser:state", listener);
  },
  onError: (callback: (message: string) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, message: string) => callback(message);
    ipcRenderer.on("browser:error", listener);
    return () => ipcRenderer.removeListener("browser:error", listener);
  }
});

export interface BrowserState {
  url: string;
  title: string;
  loading: boolean;
  canGoBack: boolean;
  canGoForward: boolean;
}

declare global {
  interface Window {
    browzer: {
      navigate(address: string): Promise<void>;
      back(): Promise<void>;
      forward(): Promise<void>;
      reload(): Promise<void>;
      home(): Promise<void>;
      setBounds(bounds: { x: number; y: number; width: number; height: number }): Promise<void>;
      clearData(): Promise<boolean>;
      onState(callback: (state: BrowserState) => void): () => void;
      onError(callback: (message: string) => void): () => void;
    };
  }
}