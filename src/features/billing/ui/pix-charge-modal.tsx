"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Modal } from "@/components/ui/modal";
import { formatBRL, type ServicePlan, type Charge } from "@/entities/billing";
import { useCoachAthletes, type AthleteListItem } from "@/entities/athlete";
import { useCreateCharge } from "../api/use-create-charge";
import { usePollCharge } from "../api/use-poll-charge";
import { useSimulatePayment } from "../api/use-simulate-payment";

type Step = "form" | "pix" | "success";

interface PixChargeModalProps {
  isOpen: boolean;
  onClose: () => void;
  servicePlans: ServicePlan[];
  /** Quando vem de uma linha da tabela, pré-preenche aluno e plano. */
  initialCharge?: Charge | null;
}

// ---------------------------------------------------------------------------
// Step 1 — Form
// ---------------------------------------------------------------------------

interface FormStepProps {
  servicePlans: ServicePlan[];
  initialCharge?: Charge | null;
  onSuccess: (charge: Charge) => void;
  onCancel: () => void;
}

function FormStep({ servicePlans, initialCharge, onSuccess, onCancel }: FormStepProps) {
  const planSelectId = useId();
  const studentInputId = useId();
  const listboxId = useId();
  const errorId = useId();

  const firstFocusRef = useRef<HTMLSelectElement>(null);

  // Pré-preenchimento a partir de uma cobrança existente (ação inline da tabela).
  const initialPlanId =
    initialCharge && servicePlans.some((p) => p.id === initialCharge.servicePlanId)
      ? (initialCharge.servicePlanId as string)
      : "";
  const initialAthlete =
    initialCharge && initialCharge.studentId
      ? { id: initialCharge.studentId, name: initialCharge.studentName }
      : null;

  const [selectedPlanId, setSelectedPlanId] = useState(initialPlanId);
  const [studentQuery, setStudentQuery] = useState(initialAthlete?.name ?? "");
  const [selectedAthlete, setSelectedAthlete] = useState<{ id: string; name: string } | null>(initialAthlete);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const { mutate, isPending, isError, reset } = useCreateCharge();
  const { data: athletesPage, isLoading: athletesLoading } = useCoachAthletes();
  const athletes = athletesPage?.items ?? [];

  const filteredAthletes = studentQuery.trim()
    ? athletes.filter((a) =>
        a.displayName.toLowerCase().includes(studentQuery.toLowerCase()),
      )
    : athletes;

  const selectedPlan = servicePlans.find((p) => p.id === selectedPlanId) ?? null;
  const showDropdown = isDropdownOpen && !athletesLoading;
  const hasResults = filteredAthletes.length > 0;

  // Focus the first interactive element when the step mounts.
  useEffect(() => {
    firstFocusRef.current?.focus();
  }, []);

  function handleAthleteSelect(athlete: AthleteListItem) {
    setSelectedAthlete({ id: athlete.athleteId, name: athlete.displayName });
    setStudentQuery(athlete.displayName);
    setIsDropdownOpen(false);
  }

  function handleStudentQueryChange(e: React.ChangeEvent<HTMLInputElement>) {
    setStudentQuery(e.target.value);
    setSelectedAthlete(null);
    setIsDropdownOpen(true);
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedPlan || !selectedAthlete) return;

    reset();
    mutate(
      {
        studentId: selectedAthlete.id,
        servicePlanId: selectedPlan.id,
        amount: selectedPlan.priceCents,
        description: selectedPlan.name,
      },
      { onSuccess },
    );
  }

  const isSubmitDisabled = isPending || !selectedPlanId || !selectedAthlete;

  return (
    <div className="p-6 sm:p-8">
      <h2 className="text-title-sm font-semibold text-gray-800 dark:text-white/90">
        Gerar cobrança PIX
      </h2>

      {isError && (
        <div
          id={errorId}
          role="alert"
          className="mt-4 rounded-xl border border-error-200 bg-error-50 px-4 py-3 text-theme-sm text-error-600 dark:border-error-500/30 dark:bg-error-500/10 dark:text-error-400"
        >
          Não foi possível gerar a cobrança. Tente novamente.
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        <div>
          <label
            htmlFor={planSelectId}
            className="mb-1.5 block text-theme-sm font-medium text-gray-700 dark:text-gray-300"
          >
            Plano de serviço
          </label>
          <select
            id={planSelectId}
            ref={firstFocusRef}
            value={selectedPlanId}
            onChange={(e) => setSelectedPlanId(e.target.value)}
            required
            aria-invalid={isError}
            aria-describedby={isError ? errorId : undefined}
            className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-theme-sm text-gray-800 shadow-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:focus:border-brand-400"
          >
            <option value="" disabled>
              Selecione um plano
            </option>
            {servicePlans.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} — {formatBRL(p.priceCents)}
                {p.interval === "month" ? "/mês" : "/sessão"}
              </option>
            ))}
          </select>
        </div>

        {/* Combobox de busca por nome do aluno */}
        <div className="relative">
          <label
            htmlFor={studentInputId}
            className="mb-1.5 block text-theme-sm font-medium text-gray-700 dark:text-gray-300"
          >
            Aluno
          </label>
          <input
            id={studentInputId}
            type="text"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={showDropdown && hasResults}
            aria-controls={listboxId}
            value={studentQuery}
            onChange={handleStudentQueryChange}
            onFocus={() => setIsDropdownOpen(true)}
            onBlur={() => setTimeout(() => setIsDropdownOpen(false), 150)}
            placeholder={athletesLoading ? "Carregando alunos…" : "Buscar por nome…"}
            disabled={athletesLoading}
            className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-theme-sm text-gray-800 shadow-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 disabled:cursor-not-allowed disabled:opacity-60 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:focus:border-brand-400"
          />

          {showDropdown && hasResults && (
            <ul
              id={listboxId}
              role="listbox"
              aria-label="Alunos"
              className="absolute z-50 mt-1 max-h-48 w-full overflow-auto rounded-lg border border-gray-200 bg-white py-1 shadow-lg dark:border-gray-700 dark:bg-gray-900"
            >
              {filteredAthletes.map((a) => (
                <li
                  key={a.athleteId}
                  role="option"
                  aria-selected={selectedAthlete?.id === a.athleteId}
                  onMouseDown={() => handleAthleteSelect(a)}
                  className="cursor-pointer px-3.5 py-2 text-theme-sm text-gray-800 hover:bg-gray-50 aria-selected:bg-brand-50 aria-selected:text-brand-600 dark:text-white/90 dark:hover:bg-gray-800 dark:aria-selected:bg-brand-500/10 dark:aria-selected:text-brand-400"
                >
                  {a.displayName}
                </li>
              ))}
            </ul>
          )}

          {showDropdown && studentQuery.trim() && !hasResults && (
            <div className="absolute z-50 mt-1 w-full rounded-lg border border-gray-200 bg-white px-3.5 py-3 text-theme-sm text-gray-400 shadow-lg dark:border-gray-700 dark:bg-gray-900">
              Nenhum aluno encontrado.
            </div>
          )}
        </div>

        {selectedPlan && (
          <p className="text-theme-sm text-gray-600 dark:text-gray-300">
            Valor:{" "}
            <span className="font-semibold text-brand-500 dark:text-brand-accent">
              {formatBRL(selectedPlan.priceCents)}
            </span>
          </p>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-theme-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={isSubmitDisabled}
            className="rounded-lg bg-brand-500 px-4 py-2.5 text-theme-sm font-medium text-white hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isPending ? "Gerando…" : "Gerar PIX"}
          </button>
        </div>
      </form>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Step 2 — PIX QR Code + polling
// ---------------------------------------------------------------------------

interface PixStepProps {
  charge: Charge;
  onPaid: () => void;
  onClose: () => void;
}

/** Returns minutes remaining from an ISO datetime string, sampled at mount time. */
function useMinutesRemaining(expiresAt: string | null): number | null {
  // Sampled once at mount — accurate enough for a display hint; the modal itself
  // is short-lived and the charge has a hard server expiry anyway.
  const [now] = useState<number>(() => Date.now());

  if (!expiresAt) return null;
  return Math.ceil((new Date(expiresAt).getTime() - now) / 60_000);
}

function PixStep({ charge, onPaid, onClose }: PixStepProps) {
  const { data: polledCharge } = usePollCharge(charge.id);
  const simulatePayment = useSimulatePayment();

  const [copied, setCopied] = useState(false);

  const minutesRemaining = useMinutesRemaining(charge.expiresAt);

  // Advance to success when polling detects payment.
  useEffect(() => {
    if (polledCharge?.status === "paid") {
      onPaid();
    }
  }, [polledCharge?.status, onPaid]);

  function handleCopy() {
    if (!charge.pixCopiaECola) return;
    void navigator.clipboard.writeText(charge.pixCopiaECola).then(() => {
      setCopied(true);
      const timer = setTimeout(() => setCopied(false), 2000);
      return () => clearTimeout(timer);
    });
  }

  return (
    <div className="p-6 sm:p-8">
      <div className="flex items-center gap-3">
        <span
          role="status"
          aria-label="Aguardando pagamento…"
          className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-brand-500 border-t-transparent"
        />
        <h2 className="text-title-sm font-semibold text-gray-800 dark:text-white/90">
          PIX gerado · aguardando pagamento
        </h2>
      </div>

      {charge.pixQrCodeBase64 && (
        <div className="mt-6 flex justify-center">
          {/* next/image requires known dimensions or a sized parent; the QR string
              is a base64 data-URI from the mock — <img> is the correct primitive here. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={charge.pixQrCodeBase64}
            alt="QR Code PIX"
            className="mx-auto h-40 w-40 rounded-xl border border-gray-200 dark:border-gray-700"
          />
        </div>
      )}

      {charge.pixCopiaECola && (
        <div className="mt-5">
          <label className="mb-1.5 block text-theme-sm font-medium text-gray-700 dark:text-gray-300">
            Copia e cola
          </label>
          <div className="flex gap-2">
            <textarea
              readOnly
              value={charge.pixCopiaECola}
              rows={3}
              className="w-full resize-none rounded-lg border border-gray-300 bg-gray-50 px-3.5 py-2.5 text-theme-xs text-gray-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
            />
            <button
              type="button"
              onClick={handleCopy}
              aria-label="Copiar código PIX"
              title="Copiar código PIX"
              className="shrink-0 self-start rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-theme-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800"
            >
              {copied ? "Copiado!" : "Copiar"}
            </button>
          </div>
        </div>
      )}

      {minutesRemaining !== null && minutesRemaining > 0 && (
        <p className="mt-3 text-theme-xs text-warning-700 dark:text-warning-400">
          Expira em {minutesRemaining} min
        </p>
      )}

      <div className="mt-6 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-theme-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800"
        >
          Fechar
        </button>

        {process.env.NODE_ENV === "development" && (
          <button
            type="button"
            disabled={simulatePayment.isPending}
            onClick={() => simulatePayment.mutate(charge.id)}
            className="rounded-lg border border-brand-500 px-4 py-2.5 text-theme-sm font-medium text-brand-500 hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-brand-accent dark:text-brand-accent dark:hover:bg-brand-500/10"
          >
            {simulatePayment.isPending ? "Simulando…" : "Simular Pagamento"}
          </button>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Step 3 — Success
// ---------------------------------------------------------------------------

interface SuccessStepProps {
  onClose: () => void;
}

function SuccessStep({ onClose }: SuccessStepProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center p-8 text-center"
    >
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-success-100 dark:bg-success-500/15">
        <svg
          aria-hidden="true"
          width="32"
          height="32"
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M6 16L13 23L26 10"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-success-600 dark:text-success-400"
          />
        </svg>
      </div>

      <h2 className="mt-5 text-title-sm font-semibold text-gray-800 dark:text-white/90">
        Pagamento confirmado!
      </h2>
      <p className="mt-2 text-theme-sm text-gray-500 dark:text-gray-400">
        A cobrança foi atualizada automaticamente.
      </p>

      <button
        type="button"
        onClick={onClose}
        className="mt-7 rounded-lg bg-brand-500 px-6 py-2.5 text-theme-sm font-medium text-white hover:bg-brand-600"
      >
        Concluir
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Inner stateful content — isolated so a `key` change resets state on close.
// ---------------------------------------------------------------------------

interface ModalContentProps {
  servicePlans: ServicePlan[];
  initialCharge?: Charge | null;
  onClose: () => void;
}

function ModalContent({ servicePlans, initialCharge, onClose }: ModalContentProps) {
  const [step, setStep] = useState<Step>("form");
  const [createdCharge, setCreatedCharge] = useState<Charge | null>(null);

  function handleChargeCreated(charge: Charge) {
    setCreatedCharge(charge);
    setStep("pix");
  }

  function handlePaid() {
    setStep("success");
  }

  if (step === "form") {
    return (
      <FormStep
        servicePlans={servicePlans}
        initialCharge={initialCharge}
        onSuccess={handleChargeCreated}
        onCancel={onClose}
      />
    );
  }

  if (step === "pix" && createdCharge) {
    return <PixStep charge={createdCharge} onPaid={handlePaid} onClose={onClose} />;
  }

  return <SuccessStep onClose={onClose} />;
}

// ---------------------------------------------------------------------------
// Root: PixChargeModal
// ---------------------------------------------------------------------------

export function PixChargeModal({ isOpen, onClose, servicePlans, initialCharge }: PixChargeModalProps) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} className="max-w-lg mx-4">
      {/*
        The `key` ties the inner tree's identity to open-state + charge context.
        Closing (isOpen → false) renders null; reopening — or opening for a
        different charge — remounts ModalContent fresh, resetting the form and
        re-seeding the pre-fill. No useEffect-based reset needed.
      */}
      <ModalContent
        key={`${String(isOpen)}-${initialCharge?.id ?? "new"}`}
        servicePlans={servicePlans}
        initialCharge={initialCharge}
        onClose={onClose}
      />
    </Modal>
  );
}
