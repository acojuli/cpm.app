import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthGuard } from "./auth-guard";

let auth = {
  isAuthenticated: true,
  isInitialized: true,
};
let active = true;
const replace = vi.fn(async () => true);

vi.mock("next/router", () => ({
  useRouter: () => ({
    isReady: true,
    asPath: "/dashboard",
    replace,
  }),
}));

vi.mock("../../hooks/use-auth", () => ({
  useAuth: () => auth,
}));

vi.mock("react-redux", () => ({
  useSelector: (selector: (state: any) => unknown) =>
    selector({
      user: { userData: { user: { email: "ana@example.com", active } } },
    }),
}));

describe("AuthGuard", () => {
  beforeEach(() => {
    auth = { isAuthenticated: true, isInitialized: true };
    active = true;
    replace.mockClear();
  });

  it("renderiza contenido solo para usuario verificado", () => {
    render(
      <AuthGuard>
        <div>Contenido privado</div>
      </AuthGuard>
    );

    expect(screen.getByText("Contenido privado")).toBeInTheDocument();
  });

  it("redirige a verificación y no renderiza contenido si active es false", async () => {
    active = false;

    render(
      <AuthGuard>
        <div>Contenido privado</div>
      </AuthGuard>
    );

    await waitFor(() => expect(replace).toHaveBeenCalled());
    expect(screen.queryByText("Contenido privado")).not.toBeInTheDocument();
    expect(replace).toHaveBeenCalledWith({
      pathname: "/email-verification",
      query: { returnUrl: "/dashboard" },
    });
  });

  it("redirige a login sin sesión", async () => {
    auth = { isAuthenticated: false, isInitialized: true };

    render(
      <AuthGuard>
        <div>Contenido privado</div>
      </AuthGuard>
    );

    await waitFor(() => expect(replace).toHaveBeenCalled());
    expect(replace).toHaveBeenCalledWith({
      pathname: "/login",
      query: { returnUrl: "/dashboard" },
    });
  });
});
