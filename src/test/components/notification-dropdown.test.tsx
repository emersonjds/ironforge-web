import { fireEvent, screen, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { describe, expect, it, vi } from "vitest";
import NotificationDropdown from "@/components/header/NotificationDropdown";
import type { Notification } from "@/entities/notification";
import { API_BASE } from "@/shared/lib/api/client";
import { MarkReadBodySchema } from "@/shared/lib/msw/notification-handlers";
import { server } from "../msw/server";
import { renderWithToasts } from "../test-utils";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/students",
}));

const ATHLETE_ID = "11111111-1111-4111-8111-111111111111";
const SESSION_ID = "22222222-2222-4222-8222-222222222222";

function makeNotification(
  index: number,
  over: Partial<Notification> = {},
): Notification {
  return {
    id: `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`,
    type: "session_completed",
    athleteId: ATHLETE_ID,
    athleteName: "Ana Souza",
    sessionId: SESSION_ID,
    sessionEndedAt: "2026-12-12T10:00:00.000Z",
    sessionNotes: null,
    readAt: null,
    createdAt: "2026-12-12T10:00:00.000Z",
    ...over,
  };
}

function serveFeed(items: Notification[]) {
  const readIds: string[][] = [];
  let feed = items;
  server.use(
    http.get(`${API_BASE}/notifications`, () =>
      HttpResponse.json({
        items: feed,
        total: feed.length,
        limit: 50,
        offset: 0,
        unreadCount: feed.filter((notification) => notification.readAt === null)
          .length,
      }),
    ),
    http.post(`${API_BASE}/notifications/read`, async ({ request }) => {
      const ids = MarkReadBodySchema.parse(await request.json()).ids ?? [];
      readIds.push(ids);
      feed = feed.map((notification) =>
        ids.includes(notification.id)
          ? { ...notification, readAt: "2026-12-13T10:00:00.000Z" }
          : notification,
      );
      return HttpResponse.json({ updated: ids.length });
    }),
  );
  return readIds;
}

const bell = () =>
  screen.getByRole("button", { name: /^Notificações$|não lida/ });

describe("sininho de notificações", () => {
  it("mostra o número de não lidas no ícone", async () => {
    serveFeed([
      makeNotification(1),
      makeNotification(2),
      makeNotification(3, { readAt: "2026-12-12T11:00:00.000Z" }),
    ]);
    renderWithToasts(<NotificationDropdown />);

    expect(
      await screen.findByRole("button", { name: "2 notificações não lidas" }),
    ).toHaveTextContent("2");
  });

  it("mostra 9+ acima de nove não lidas", async () => {
    serveFeed(
      Array.from({ length: 12 }, (_, index) => makeNotification(index + 1)),
    );
    renderWithToasts(<NotificationDropdown />);

    expect(
      await screen.findByRole("button", { name: "12 notificações não lidas" }),
    ).toHaveTextContent("9+");
  });

  it("esconde o contador quando não há não lidas", async () => {
    serveFeed([makeNotification(1, { readAt: "2026-12-12T11:00:00.000Z" })]);
    renderWithToasts(<NotificationDropdown />);

    await waitFor(() => expect(bell()).toHaveAccessibleName("Notificações"));
    expect(bell()).not.toHaveTextContent(/\d/);
  });

  it("ao abrir, marca as visíveis como lidas e limpa o contador", async () => {
    const readIds = serveFeed([makeNotification(1), makeNotification(2)]);
    renderWithToasts(<NotificationDropdown />);

    fireEvent.click(
      await screen.findByRole("button", { name: "2 notificações não lidas" }),
    );

    await waitFor(() => expect(bell()).toHaveAccessibleName("Notificações"));
    await waitFor(() =>
      expect(readIds).toEqual([
        [makeNotification(1).id, makeNotification(2).id],
      ]),
    );
  });

  it("desfaz a marcação e avisa quando a API falha", async () => {
    serveFeed([makeNotification(1)]);
    server.use(
      http.post(
        `${API_BASE}/notifications/read`,
        () => new HttpResponse(null, { status: 500 }),
      ),
    );
    renderWithToasts(<NotificationDropdown />);

    fireEvent.click(
      await screen.findByRole("button", { name: "1 notificação não lida" }),
    );

    expect(
      await screen.findByText(
        "Não foi possível marcar as notificações como lidas.",
      ),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(bell()).toHaveAccessibleName("1 notificação não lida"),
    );
  });

  it("destaca a observação do aluno", async () => {
    serveFeed([
      makeNotification(1, {
        sessionNotes: "Senti dor no joelho no agachamento.",
      }),
    ]);
    renderWithToasts(<NotificationDropdown />);

    fireEvent.click(
      await screen.findByRole("button", { name: "1 notificação não lida" }),
    );

    const note = await screen.findByText(/Senti dor no joelho/);
    expect(note.closest("blockquote")).not.toBeNull();
  });

  it("leva à aba de treinos do aluno", async () => {
    serveFeed([makeNotification(1)]);
    renderWithToasts(<NotificationDropdown />);

    fireEvent.click(
      await screen.findByRole("button", { name: "1 notificação não lida" }),
    );

    const link = await screen.findByRole("link", {
      name: /Ana Souza concluiu um treino/,
    });
    expect(link).toHaveAttribute(
      "href",
      `/students/${ATHLETE_ID}?tab=treinos&session=${SESSION_ID}`,
    );
  });

  it("sem sessão, leva só à aba de treinos", async () => {
    serveFeed([makeNotification(1, { sessionId: null })]);
    renderWithToasts(<NotificationDropdown />);

    fireEvent.click(
      await screen.findByRole("button", { name: "1 notificação não lida" }),
    );

    const link = await screen.findByRole("link", {
      name: /Ana Souza concluiu um treino/,
    });
    expect(link).toHaveAttribute("href", `/students/${ATHLETE_ID}?tab=treinos`);
  });

  it("mostra o estado vazio com texto próprio", async () => {
    serveFeed([]);
    renderWithToasts(<NotificationDropdown />);

    fireEvent.click(bell());

    expect(
      await screen.findByText(
        "Nenhuma notificação ainda. Quando um aluno concluir um treino, ele aparece aqui.",
      ),
    ).toBeInTheDocument();
  });

  it("mostra o erro e tenta de novo", async () => {
    server.use(
      http.get(
        `${API_BASE}/notifications`,
        () => new HttpResponse(null, { status: 500 }),
      ),
    );
    renderWithToasts(<NotificationDropdown />);

    fireEvent.click(bell());

    expect(
      await screen.findByText("Não foi possível carregar as notificações."),
    ).toBeInTheDocument();

    serveFeed([makeNotification(1, { readAt: "2026-12-12T11:00:00.000Z" })]);
    fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));

    expect(
      await screen.findByRole("link", { name: /Ana Souza concluiu um treino/ }),
    ).toBeInTheDocument();
  });
});
