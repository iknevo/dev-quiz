import { describe, expect, it } from "vitest";

import { hasRole, toRole } from "./user.types";

describe("roles", () => {
  it("reads unknown or missing roles as a player", () => {
    expect(toRole(undefined)).toBe("user");
    expect(toRole("superuser")).toBe("user");
    expect(toRole("contributor")).toBe("contributor");
  });

  it("ranks user < contributor < admin", () => {
    expect(hasRole("admin", "contributor")).toBe(true);
    expect(hasRole("contributor", "contributor")).toBe(true);
    expect(hasRole("contributor", "admin")).toBe(false);
    expect(hasRole("user", "contributor")).toBe(false);
    expect(hasRole(null, "user")).toBe(true);
  });
});
