import { getOrganizationSlug, isWebOrigin } from "./web-origins";

describe("origins of the web app", () => {
  const original = process.env.CALLBACK_URL;
  beforeEach(() => {
    process.env.CALLBACK_URL = "https://retromachine.eu/loading";
  });
  afterEach(() => {
    process.env.CALLBACK_URL = original;
  });

  it("accepts the main address and the subdomains of organizations", () => {
    expect(isWebOrigin("https://retromachine.eu")).toBe(true);
    expect(isWebOrigin("https://nordwind.retromachine.eu")).toBe(true);
    expect(getOrganizationSlug("https://nordwind.retromachine.eu")).toBe(
      "nordwind",
    );
    expect(getOrganizationSlug("https://retromachine.eu")).toBeUndefined();
  });

  it.each([
    "http://nordwind.retromachine.eu",
    "https://nordwind.retromachine.eu:8443",
    "https://nordwind.retromachine.eu/",
    "https://nordwind.retromachine.eu.evil.test",
    "https://evil.test/.retromachine.eu",
    "https://user@nordwind.retromachine.eu",
    "https://a.nordwind.retromachine.eu",
    "https://Nordwind.retromachine.eu",
    "https://nordwindretromachine.eu",
    "https://.retromachine.eu",
    "https://status.retromachine.eu",
    "https://evil.test",
    "null",
    "",
  ])("refuses %j", (origin) => {
    expect(isWebOrigin(origin)).toBe(false);
  });

  it("keeps the port of a local address", () => {
    process.env.CALLBACK_URL = "http://retro.localhost:8080/loading";

    expect(isWebOrigin("http://nordwind.retro.localhost:8080")).toBe(true);
    expect(isWebOrigin("http://nordwind.retro.localhost:3000")).toBe(false);
  });
});
