import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { JWTRegister } from "./jwt-register";

const register = vi.fn(async () => undefined);
const push = vi.fn(async () => true);

vi.mock("../../hooks/use-auth", () => ({
  useAuth: () => ({ register }),
}));

vi.mock("next/router", () => ({
  useRouter: () => ({ query: {}, push }),
}));

vi.mock("../../hooks/use-mounted", () => ({
  useMounted: () => () => true,
}));

describe("JWTRegister", () => {
  it("envía termsAccepted después de aceptar los términos", async () => {
    const user = userEvent.setup();
    render(<JWTRegister />);

    await user.type(screen.getByLabelText("Nombre"), "Ana");
    await user.type(screen.getByLabelText("Apellido"), "Prueba");
    await user.type(screen.getByLabelText("Email"), "ana@example.com");
    await user.type(screen.getByLabelText("Contraseña"), "Password1!");
    await user.type(screen.getByLabelText("Confirmá tu contraseña"), "Password1!");
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: "Crear cuenta" }));

    await waitFor(() => {
      expect(register).toHaveBeenCalledWith(
        "Ana",
        "Prueba",
        "ana@example.com",
        "Password1!",
        true
      );
    });
  });

  it("no registra si faltan los términos", async () => {
    const user = userEvent.setup();
    render(<JWTRegister />);

    await user.click(screen.getByRole("button", { name: "Crear cuenta" }));

    expect(register).not.toHaveBeenCalled();
    expect(
      await screen.findByText("Debes aceptar los Terminos y condiciones")
    ).toBeInTheDocument();
  });
});
