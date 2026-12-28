import { describe, expect, it, vi } from "vitest";
import axios from "axios";
import {
  ACCESS_TOKEN_KEY,
  AUTH_HEADER,
} from "./api-config";
import {
  apiClient,
  getAccessToken,
  isPublicEndpoint,
  UNAUTHORIZED_EVENT,
  VERIFICATION_REQUIRED_EVENT,
} from "./api-client";

describe("apiClient", () => {
  it("clasifica endpoints públicos", () => {
    expect(isPublicEndpoint("/auth/login")).toBe(true);
    expect(isPublicEndpoint("/auth/register?source=test")).toBe(true);
    expect(isPublicEndpoint("/users/verify-email")).toBe(true);
    expect(isPublicEndpoint("/users")).toBe(false);
  });

  it("lee el token sin exponer errores de storage", () => {
    localStorage.setItem(ACCESS_TOKEN_KEY, "token-1");
    expect(getAccessToken()).toBe("token-1");
  });

  it("la configuración usa el header exacto requerido", () => {
    expect(AUTH_HEADER).toBe("cpm_user_app_token");
  });

  it("emite evento 403 sin convertirlo en logout", () => {
    const unauthorized = vi.fn();
    const verification = vi.fn();
    window.addEventListener(UNAUTHORIZED_EVENT, unauthorized);
    window.addEventListener(VERIFICATION_REQUIRED_EVENT, verification);

    const responseInterceptor = (apiClient.interceptors.response as any)
      .handlers[0].rejected;
    const error = {
      response: {
        status: 403,
        data: { code: "EMAIL_NOT_VERIFIED" },
      },
      config: { url: "/platform/session" },
    };

    return responseInterceptor(error).catch(() => {
      expect(verification).toHaveBeenCalledTimes(1);
      expect(unauthorized).not.toHaveBeenCalled();
    });
  });

  it("emite logout para 401 privado", () => {
    const unauthorized = vi.fn();
    window.addEventListener(UNAUTHORIZED_EVENT, unauthorized);

    const responseInterceptor = (apiClient.interceptors.response as any)
      .handlers[0].rejected;

    return responseInterceptor({
      response: { status: 401, data: {} },
      config: { url: "/users" },
    }).catch(() => {
      expect(unauthorized).toHaveBeenCalledTimes(1);
    });
  });

  it("no agrega token a una petición pública", async () => {
    localStorage.setItem(ACCESS_TOKEN_KEY, "secret");
    const requestInterceptor = (apiClient.interceptors.request as any)
      .handlers[0].fulfilled;

    const config = await requestInterceptor({
      url: "/auth/register",
      headers: {},
    });

    expect(config.headers[AUTH_HEADER]).toBeUndefined();
  });

  it("axios conserva la base del cliente", () => {
    expect(axios.isAxiosError).toBeTypeOf("function");
    expect(apiClient.defaults.baseURL).toContain("/api");
  });
});
