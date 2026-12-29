import { describe, expect, it, vi } from "vitest";
import ApiClient from "./api-client";
import { authApi } from "./api-auth";

vi.mock("./api-client", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    postWithoutAuth: vi.fn(),
  },
}));

const mockedClient = vi.mocked(ApiClient, true);
const response = <T>(data: T) => ({
  data,
  status: 200,
  statusText: "OK",
  headers: {},
  config: {},
});

describe("authApi", () => {
  it("registra con termsAccepted en el contrato", async () => {
    mockedClient.post.mockResolvedValueOnce(response({
      id: "user-1",
      email: "ana@example.com",
      active: false,
      terms: "accepted",
      emailSent: true,
    }));

    await authApi.register({
      firstname: "Ana",
      lastname: "Prueba",
      email: "ana@example.com",
      password: "Password1!",
      termsAccepted: true,
    });

    expect(mockedClient.post).toHaveBeenCalledWith("/auth/register", {
      firstname: "Ana",
      lastname: "Prueba",
      email: "ana@example.com",
      password: "Password1!",
      termsAccepted: true,
    });
  });

  it("normaliza termsAccepted como boolean literal", async () => {
    mockedClient.post.mockResolvedValueOnce(response({
      id: "user-1",
      email: "ana@example.com",
      active: false,
      terms: "accepted",
      emailSent: true,
    }));

    await authApi.register({
      firstname: "Ana",
      lastname: "Prueba",
      email: "ana@example.com",
      password: "Password1!",
      termsAccepted: true,
    });

    expect(mockedClient.post.mock.calls.at(-1)?.[1]).toMatchObject({
      termsAccepted: true,
    });
  });

  it("verifica el email enviando el token solo en el body", async () => {
    mockedClient.postWithoutAuth.mockResolvedValueOnce(response({ active: true }));

    await authApi.verifyEmail("secret-token");

    expect(mockedClient.postWithoutAuth).toHaveBeenCalledWith(
      "/users/verify-email",
      { token: "secret-token" }
    );
  });

  it("normaliza la respuesta parcial de /users", async () => {
    mockedClient.get.mockResolvedValueOnce(response({
      email: "ana@example.com",
      active: false,
      verification_required: true,
    }));

    const user = await authApi.me();

    expect(user).toMatchObject({
      email: "ana@example.com",
      active: false,
      verification_required: true,
      balance: { available: 0, invested: 0, locked: 0 },
    });
  });

  it("llama al logout remoto con body vacío", async () => {
    mockedClient.post.mockResolvedValueOnce(response({}));

    await authApi.logout();

    expect(mockedClient.post).toHaveBeenCalledWith("/auth/logout", {});
  });

  it("reenvía la verificación con body vacío", async () => {
    mockedClient.post.mockResolvedValueOnce(response({ message: "sent" }));

    await authApi.resendVerification();

    expect(mockedClient.post).toHaveBeenCalledWith(
      "/users/resend-verification",
      {}
    );
  });
});
