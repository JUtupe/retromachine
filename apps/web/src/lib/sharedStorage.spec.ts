import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  process.env.RETRO_WEB_API_URL = "https://retromachine.eu/api/rest/v1/";
});

import { sharedStorage } from "@/lib/sharedStorage";

/** Cookies of the whole site, as they are sent to every address of it. */
const cookies = new Map<string, string>();
const written: string[] = [];

const open = (hostname: string) => {
  const values = new Map<string, string>();
  vi.stubGlobal("window", { location: { hostname, protocol: "https:" } });
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
  });
  return values;
};

beforeEach(() => {
  vi.stubGlobal("document", {
    get cookie() {
      return [...cookies].map((pair) => pair.join("=")).join("; ");
    },
    set cookie(text: string) {
      written.push(text);
      const [name, value] = text.split(";")[0].split("=");
      const expires = /expires=([^;]+)/.exec(text)?.[1];
      if (expires && Date.parse(expires) < Date.now()) cookies.delete(name);
      else cookies.set(name, value);
    },
  });
});

afterEach(() => {
  cookies.clear();
  written.length = 0;
  vi.unstubAllGlobals();
});

describe("storage shared by the addresses of the app", () => {
  it("carries a choice to an organization and back", () => {
    open("retromachine.eu");
    sharedStorage.setItem("retromachina:language", "en");

    open("nordwind.retromachine.eu");
    expect(sharedStorage.getItem("retromachina:language")).toBe("en");
    sharedStorage.setItem("retromachina:language", "pl");

    open("retromachine.eu");
    expect(sharedStorage.getItem("retromachina:language")).toBe("pl");
    expect(written[0]).toMatch(/domain=retromachine\.eu/);
    expect(written[0]).toMatch(/secure/);
  });

  it("takes along what was chosen before there was the cookie", () => {
    open("retromachine.eu").set("consent", "denied");
    expect(sharedStorage.getItem("consent")).toBe("denied");

    open("nordwind.retromachine.eu");
    expect(sharedStorage.getItem("consent")).toBe("denied");
  });

  it("forgets a removed choice everywhere", () => {
    open("retromachine.eu");
    sharedStorage.setItem("theme", '{"state":{"theme":"dark"}}');
    sharedStorage.removeItem("theme");

    open("nordwind.retromachine.eu");
    expect(sharedStorage.getItem("theme")).toBeNull();
  });

  it("sets no cookie at an address of somebody else", () => {
    const values = open("localhost");
    sharedStorage.setItem("theme", "dark");

    expect(values.get("theme")).toBe("dark");
    expect(written).toEqual([]);
  });
});
