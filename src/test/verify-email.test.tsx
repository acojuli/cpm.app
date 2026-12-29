import { StrictMode } from "react";
import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import VerifyEmailPage from "src/pages/verify-email";

const { verifyEmail, refreshUser, push } = vi.hoisted(() => ({
  verifyEmail: vi.fn(async () => ({ active: true })),
  refreshUser: vi.fn(async () => ({ active: true })),
  push: vi.fn(async () => true),
}));

vi.mock("next/router", () => ({
  useRouter: () => ({
    isReady: true,
    query: { token: "verification-token", returnUrl: "/dashboard" },
    push,
  }),
}));

vi.mock("src/hooks/use-auth", () => ({
  useAuth: () => ({
    isAuthenticated: true,
    isInitialized: true,
    refreshUser,
  }),
}));

vi.mock("src/services/api-auth", () => ({
  authApi: { verifyEmail },
  toApiError: (error: unknown) =>
    error instanceof Error ? error : new Error("error"),
}));

vi.mock("src/components/authentication/auth-shell", () => ({
  AuthShell: ({ children, description, title }: any) => (
    <main>
      <h1>{title}</h1>
      <p>{description}</p>
      {children}
    </main>
  ),
}));

describe("VerifyEmailPage", () => {
  beforeEach(() => {
    verifyEmail.mockClear();
    refreshUser.mockClear();
  });

  it("consume el token una sola vez bajo Strict Mode", async () => {
    render(
      <StrictMode>
        <VerifyEmailPage />
      </StrictMode>
    );

    await waitFor(() => expect(verifyEmail).toHaveBeenCalledTimes(1));
    expect(verifyEmail).toHaveBeenCalledWith("verification-token");
    expect(
      await screen.findByText("¡Email verificado correctamente!")
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Continuar" })).toBeInTheDocument();
  });
});
