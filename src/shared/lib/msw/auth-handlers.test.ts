import { describe, expect, it } from "vitest";
import { endSession, restoreSession, signIn } from "@/entities/session";
import { TEST_SESSION } from "./auth-handlers";

describe("mock session handlers", () => {
  it("refresh answers 401 after logout and works again after login", async () => {
    await endSession();
    await expect(restoreSession()).rejects.toMatchObject({ status: 401 });

    await signIn({
      email: TEST_SESSION.user.email,
      password: "demo-ironforge-2026",
    });
    await expect(restoreSession()).resolves.toMatchObject({
      accessToken: TEST_SESSION.accessToken,
    });
  });
});
