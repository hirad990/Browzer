export {};
type BrowzerState = {
  url: string;
  title: string;
  loading: boolean;
  canGoBack: boolean;
  canGoForward: boolean;
};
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
      onState(callback: (state: BrowzerState) => void): () => void;
      onError(callback: (message: string) => void): () => void;
    };
  }
}