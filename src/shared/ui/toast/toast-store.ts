import { create } from "zustand";

export type ToastTone = "success" | "error" | "warning" | "info";

export type Toast = {
  id: string;
  tone: ToastTone;
  message: string;
  duration: number;
};

const MAX_TOASTS = 3;

const DURATION_BY_TONE: Record<ToastTone, number> = {
  success: 4000,
  info: 4000,
  warning: 4000,
  error: 6000,
};

type ToastStore = {
  toasts: Toast[];
  push: (tone: ToastTone, message: string) => string;
  dismiss: (id: string) => void;
};

export const useToastStore = create<ToastStore>((set) => ({
  toasts: [],
  push: (tone, message) => {
    const id = crypto.randomUUID();
    const toast: Toast = {
      id,
      tone,
      message,
      duration: DURATION_BY_TONE[tone],
    };
    set((state) => ({ toasts: [...state.toasts, toast].slice(-MAX_TOASTS) }));
    return id;
  },
  dismiss: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((toast) => toast.id !== id),
    })),
}));
