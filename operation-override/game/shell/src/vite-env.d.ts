/// <reference types="vite/client" />

declare module "*.css";

interface Window {
  OOTeacher?: {
    isOn: () => boolean;
    open: () => void;
    off: () => void;
    canOpen: (id: string) => boolean;
    markChecked: (id: string) => void;
    markFinished?: (id: string) => boolean;
    doAgain: (id: string) => void;
    skip: (id: string) => void;
    source?: string;
    on?: (fn: (detail: { action?: string; id?: string }) => void) => () => void;
  };
}
