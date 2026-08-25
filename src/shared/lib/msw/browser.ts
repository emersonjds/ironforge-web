import { setupWorker } from "msw/browser";
import { handlers } from "./handlers";

// Worker MSW para mockar a API no browser durante o desenvolvimento (sem backend).
export const worker = setupWorker(...handlers);
