import { fireEvent, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";
import SignInForm from "@/components/auth/SignInForm";
import { AuthProvider } from "@/context/AuthContext";
import { server } from "../msw/server";
import { renderWithProviders } from "../test-utils";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/signin",
}));

function renderForm() {
  renderWithProviders(
    <AuthProvider>
      <SignInForm />
    </AuthProvider>,
  );
}

function submit(email: string, password: string) {
  fireEvent.change(screen.getByLabelText(/e-mail/i), {
    target: { value: email },
  });
  fireEvent.change(screen.getByLabelText(/^senha/i), {
    target: { value: password },
  });
  fireEvent.click(screen.getByRole("button", { name: "Entrar" }));
}

function failLogin(status: number, code: string) {
  server.use(
    http.post("*/api/session/login", () =>
      HttpResponse.json(
        { error: { code, message: code, details: {} } },
        { status },
      ),
    ),
  );
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("SignInForm", () => {
  it("flags both fields when submitted empty", async () => {
    renderForm();
    fireEvent.click(screen.getByRole("button", { name: "Entrar" }));

    expect(await screen.findByLabelText(/e-mail/i)).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(screen.getByLabelText(/^senha/i)).toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });

  it("shows invalid credentials on 401", async () => {
    renderForm();
    submit("personal@ironforge.test", "senha-errada");
    expect(
      await screen.findByText("E-mail ou senha inválidos."),
    ).toBeInTheDocument();
  });

  it("sends a student account to the app", async () => {
    failLogin(403, "ATHLETE_ACCOUNT");
    renderForm();
    submit("aluno@ironforge.test", "qualquer-senha");
    expect(
      await screen.findByText(/esta conta é de aluno/i),
    ).toBeInTheDocument();
  });

  it("shows a generic message for any other failure", async () => {
    failLogin(500, "BOOM");
    renderForm();
    submit("personal@ironforge.test", "qualquer-senha");
    expect(
      await screen.findByText("Não foi possível entrar. Tente novamente."),
    ).toBeInTheDocument();
  });

  it("toggles password visibility from a named button", () => {
    renderForm();
    const password = screen.getByLabelText(/^senha/i);
    expect(password).toHaveAttribute("type", "password");

    fireEvent.click(screen.getByRole("button", { name: "Mostrar senha" }));
    expect(password).toHaveAttribute("type", "text");

    fireEvent.click(screen.getByRole("button", { name: "Ocultar senha" }));
    expect(password).toHaveAttribute("type", "password");
  });

  it("prefills development credentials only in development", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("NEXT_PUBLIC_DEV_EMAIL", "dev@ironforge.test");
    vi.stubEnv("NEXT_PUBLIC_DEV_PASSWORD", "dev-senha");
    const { default: DevSignInForm } = await import(
      "@/components/auth/SignInForm"
    );
    const { AuthProvider: DevAuthProvider } = await import(
      "@/context/AuthContext"
    );
    renderWithProviders(
      <DevAuthProvider>
        <DevSignInForm />
      </DevAuthProvider>,
    );
    expect(screen.getByLabelText(/e-mail/i)).toHaveValue("dev@ironforge.test");
  });

  it("leaves development credentials blank when they are not configured", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("NEXT_PUBLIC_DEV_EMAIL", undefined);
    vi.stubEnv("NEXT_PUBLIC_DEV_PASSWORD", undefined);
    const { default: DevSignInForm } = await import(
      "@/components/auth/SignInForm"
    );
    const { AuthProvider: DevAuthProvider } = await import(
      "@/context/AuthContext"
    );
    renderWithProviders(
      <DevAuthProvider>
        <DevSignInForm />
      </DevAuthProvider>,
    );
    expect(screen.getByLabelText(/e-mail/i)).toHaveValue("");
  });
});
