import { BillingOverviewSchema, type BillingOverview } from "@/entities/billing";
import { apiGet } from "./client";

// TODO(auth): token virá da sessão do coach quando o backend existir.
const TOKEN = "dev-coach";

/** GET /coach/billing — assinatura SaaS + planos de serviço + cobranças. */
export function getBillingOverview(): Promise<BillingOverview> {
  return apiGet("/coach/billing", BillingOverviewSchema, { token: TOKEN });
}
