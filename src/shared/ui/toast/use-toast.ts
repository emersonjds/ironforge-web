import { useToastStore } from "./toast-store";

type CodeMessage<Message extends string> = Message &
  (string extends Message ? never : unknown);

export function useToast() {
  const push = useToastStore((state) => state.push);

  return {
    success: <const Message extends string>(message: CodeMessage<Message>) =>
      push("success", message),
    error: <const Message extends string>(message: CodeMessage<Message>) =>
      push("error", message),
    warning: <const Message extends string>(message: CodeMessage<Message>) =>
      push("warning", message),
    info: <const Message extends string>(message: CodeMessage<Message>) =>
      push("info", message),
  };
}
