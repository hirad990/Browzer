export {};
type BrowzerState = { url: string; title: string; loading: boolean; canGoBack: boolean; canGoForward: boolean };
type BrowzerTab = { id: number; title: string; url: string; active: boolean };
type BrowzerBookmark = { id: number; title: string; url: string; createdAt: number };
type BrowzerDownload = { id: number; filename: string; path: string; url: string; state: string; received: number; total: number };
declare global {
  interface Window {
    browzer: {
      navigate(address: string): Promise<void>;
      back(): Promise<void>;
      forward(): Promise<void>;
      reload(): Promise<void>;
      home(): Promise<void>;
      find(text: string): Promise<void>;
      stopFind(): Promise<void>;
      zoom(factor: number): Promise<void>;
      getZoom(): Promise<number>;
      devtools(): Promise<void>;
      print(): Promise<void>;
      mute(muted: boolean): Promise<void>;
      duplicateTab(): Promise<number>;
      savePage(): Promise<boolean>;
      fullscreen(): Promise<boolean>;
      setBounds(bounds: { x: number; y: number; width: number; height: number }): Promise<void>;
      newTab(url?: string): Promise<number>;
      activateTab(id: number): Promise<void>;
      closeTab(id: number): Promise<void>;
      listBookmarks(): Promise<BrowzerBookmark[]>;
      addBookmark(item: { title: string; url: string }): Promise<boolean>;
      removeBookmark(id: number): Promise<boolean>;
      listHistory(): Promise<Array<{ title: string; url: string; visitedAt: number }>>;
      clearHistory(): Promise<boolean>;
      listDownloads(): Promise<BrowzerDownload[]>;
      openDownload(id: number): Promise<void>;
      downloadAction(id: number, action: "pause" | "resume" | "cancel"): Promise<boolean>;
      clearData(): Promise<boolean>;
      onState(callback: (state: BrowzerState) => void): () => void;
      onTabs(callback: (tabs: BrowzerTab[]) => void): () => void;
      onDownloads(callback: (items: BrowzerDownload[]) => void): () => void;
      onError(callback: (message: string) => void): () => void;
    };
  }
}