import { describe, expect, it } from "vitest";

import { signBanToken, verifyBanToken } from "./ban-token";

const SECRET = "test-secret-test-secret-test-secret!";
const USER = "65a0000000000000000000ab";

describe("ban token", () => {
  it("round-trips a user id", () => {
    expect(verifyBanToken(signBanToken(USER, SECRET), SECRET)).toBe(USER);
  });

  it("rejects a token for another user, a wrong secret, or garbage", () => {
    const token = signBanToken(USER, SECRET);
    const otherUser = token.replace(USER, "65a0000000000000000000ac");

    expect(verifyBanToken(otherUser, SECRET)).toBeNull();
    expect(verifyBanToken(token, `${SECRET}x`)).toBeNull();
    expect(verifyBanToken("Banned for spam, call 555-0100", SECRET)).toBeNull();
    expect(verifyBanToken(null, SECRET)).toBeNull();
  });
});
