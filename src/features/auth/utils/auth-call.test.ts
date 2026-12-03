import { describe, expect, it } from "vitest";

import { NETWORK_ERROR, authCall } from "./auth-call";

describe("authCall", () => {
  it("passes successful and error results through", async () => {
    await expect(authCall(async () => ({ data: 1, error: null }))).resolves.toEqual({
      data: 1,
      error: null,
    });
    const failed = { data: null, error: { code: "INVALID_TOKEN" } };

    await expect(authCall(async () => failed)).resolves.toBe(failed);
  });

  it("turns a thrown network failure into a NETWORK_ERROR result", async () => {
    const result = await authCall(async () => {
      throw new TypeError("Failed to fetch");
    });

    expect(result).toEqual({ data: null, error: NETWORK_ERROR });
  });
});
