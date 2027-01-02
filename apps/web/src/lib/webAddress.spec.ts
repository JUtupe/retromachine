import { describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  process.env.RETRO_WEB_API_URL = "https://retromachine.eu/api/rest/v1/";
});

import { getMainOrigin, isSubdomain } from "@/lib/webAddress";

describe("address of the app", () => {
  it("tells the subdomains from the main address and other sites", () => {
    expect(isSubdomain("nordwind.retromachine.eu")).toBe(true);
    expect(isSubdomain("retromachine.eu")).toBe(false);
    expect(isSubdomain("notretromachine.eu")).toBe(false);
    expect(isSubdomain("retromachine.eu.evil.test")).toBe(false);
  });

  it("does not take every address for a subdomain without the API", () => {
    expect(isSubdomain("nordwind.retromachine.eu", "")).toBe(false);
  });

  it("hides the organization in the origin", () => {
    expect(getMainOrigin(new URL("https://nordwind.retromachine.eu"))).toBe(
      "https://retromachine.eu",
    );
    expect(getMainOrigin(new URL("http://localhost:8080"))).toBe(
      "http://localhost:8080",
    );
  });
});
