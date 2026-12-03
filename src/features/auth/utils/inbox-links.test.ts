import { describe, expect, it } from "vitest";

import { inboxLinkFor } from "./inbox-links";

describe("inboxLinkFor", () => {
  it.each([
    ["me@gmail.com", "Open Gmail"],
    ["Me@GoogleMail.com", "Open Gmail"],
    ["me@hotmail.com", "Open Outlook"],
    ["me@proton.me", "Open Proton Mail"],
  ])("%s → %s", (email, label) => {
    expect(inboxLinkFor(email)?.label).toBe(label);
  });

  it.each(["me@company.dev", "not-an-email", ""])("returns null for %s", (email) => {
    expect(inboxLinkFor(email)).toBeNull();
  });
});
