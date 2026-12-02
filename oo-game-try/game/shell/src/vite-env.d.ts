/// <reference types="vite/client" />

declare module "*.css";

interface Window {
  OOTeacher?: {
    isOn: () => boolean;
    open: () => void;
    off: () => void;
    canOpen: (id: string) => boolean;
    markChecked: (id: string) => void;
    doAgain: (id: string) => void;
    skip: (id: string) => void;
    source?: string;
  };
}
