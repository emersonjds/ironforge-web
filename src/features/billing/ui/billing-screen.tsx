"use client";

const USED = 12;
const LIMIT = 20;

const SERVICE_PLANS = [
  { id: "p1", name: "Básico", price: "R$ 120/mês", students: 7 },
  { id: "p2", name: "Premium", price: "R$ 220/mês", students: 4 },
  { id: "p3", name: "Avulso", price: "R$ 80/sessão", students: 1 },
];

const CHARGES = [
  { id: "c1", student: "Ana Personal", plan: "Premium", amount: "R$ 220,00", status: "Pago" },
  { id: "c2", student: "Bruno Aluno", plan: "Básico", amount: "R$ 120,00", status: "Pago" },
  { id: "c3", student: "Carla Inácio", plan: "Básico", amount: "R$ 120,00", status: "Pendente" },
];

export function BillingScreen() {
  const pct = Math.round((USED / LIMIT) * 100);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-title-sm font-semibold text-gray-800 dark:text-white/90">Cobrança</h1>
        <p className="mt-1 text-theme-sm text-gray-500 dark:text-gray-400">
          Seu plano na IronForge e a cobrança recorrente dos seus alunos.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="rounded-2xl border border-gray-200 bg-white p-6 lg:col-span-1 dark:border-gray-800 dark:bg-white/[0.03]">
          <p className="text-theme-sm text-gray-500 dark:text-gray-400">Seu plano</p>
          <p className="mt-1 text-title-sm font-bold text-gray-800 dark:text-white/90">Pro</p>
          <div className="mt-4">
            <div className="flex justify-between text-theme-xs text-gray-500 dark:text-gray-400">
              <span>{USED} de {LIMIT} alunos</span><span>{pct}%</span>
            </div>
            <div className="mt-1 h-2 rounded-full bg-gray-100 dark:bg-gray-800">
              <div className="h-2 rounded-full bg-brand-500" style={{ width: `${pct}%` }} />
            </div>
          </div>
          <button type="button" className="mt-5 w-full rounded-lg bg-brand-500 px-4 py-2.5 text-theme-sm font-medium text-white hover:bg-brand-600">
            Fazer upgrade p/ Elite
          </button>
        </section>

        <section className="rounded-2xl border border-gray-200 bg-white p-6 lg:col-span-2 dark:border-gray-800 dark:bg-white/[0.03]">
          <div className="flex items-center justify-between">
            <h2 className="text-theme-sm font-semibold text-gray-800 dark:text-white/90">Planos de serviço</h2>
            <button type="button" className="text-theme-sm font-medium text-brand-500 hover:underline">+ Novo plano</button>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {SERVICE_PLANS.map((p) => (
              <div key={p.id} className="rounded-xl border border-gray-200 p-4 dark:border-gray-800">
                <p className="text-theme-sm font-semibold text-gray-800 dark:text-white/90">{p.name}</p>
                <p className="mt-1 text-theme-sm text-brand-500">{p.price}</p>
                <p className="mt-2 text-theme-xs text-gray-500">{p.students} aluno(s)</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
        <h2 className="border-b border-gray-200 px-5 py-4 text-theme-sm font-semibold text-gray-800 dark:border-gray-800 dark:text-white/90">
          Cobranças recentes
        </h2>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left">
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-800">
                {["Aluno", "Plano", "Valor", "Status"].map((c) => (
                  <th key={c} scope="col" className="px-5 py-3 text-theme-xs font-medium text-gray-500 dark:text-gray-400">{c}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {CHARGES.map((c) => (
                <tr key={c.id}>
                  <td className="px-5 py-4 text-theme-sm font-medium text-gray-800 dark:text-white/90">{c.student}</td>
                  <td className="px-5 py-4 text-theme-sm text-gray-600 dark:text-gray-300">{c.plan}</td>
                  <td className="px-5 py-4 text-theme-sm text-gray-600 dark:text-gray-300">{c.amount}</td>
                  <td className="px-5 py-4">
                    <span className={c.status === "Pago"
                      ? "rounded-full bg-brand-50 px-2.5 py-0.5 text-theme-xs font-medium text-brand-500 dark:bg-brand-500/15 dark:text-brand-400"
                      : "rounded-full bg-warning-50 px-2.5 py-0.5 text-theme-xs font-medium text-warning-700 dark:bg-warning-500/15 dark:text-warning-400"}>
                      {c.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
