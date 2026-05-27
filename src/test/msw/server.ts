import { setupServer } from "msw/node";
import { handlers } from "./handlers";

// Servidor MSW (Node) usado nos testes de integração — ver src/test/setup.ts.
export const server = setupServer(...handlers);
