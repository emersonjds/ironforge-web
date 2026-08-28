import { useToastStore } from "./toast-store";

export function useToast() {
  const push = useToastStore((state) => state.push);

  return {
    success: (message: string) => push("success", message),
    error: (message: string) => push("error", message),
    warning: (message: string) => push("warning", message),
    info: (message: string) => push("info", message),
  };
}
