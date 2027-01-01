import { describe, expect, it } from "vitest";
import { readCampaign } from "./campaign";

describe("readCampaign", () => {
  it("keeps the campaign and nothing else", () => {
    expect(
      readCampaign(
        "?code=secret&utm_source=newsletter&utm_medium=email&utm_campaign=2027-01&utm_content=x",
      ),
    ).toBe("?utm_source=newsletter&utm_medium=email&utm_campaign=2027-01");
  });

  it.each([
    "someone@example.com",
    "https://example.com/a",
    "two words",
    "x".repeat(51),
    "",
  ])("drops a value that is not a label: %s", (value) => {
    const params = new URLSearchParams({ utm_source: value });
    expect(readCampaign(`?${params}`)).toBe("");
  });

  it("is empty without a campaign", () => {
    expect(readCampaign("")).toBe("");
    expect(readCampaign("?teamId=3f0c")).toBe("");
  });
});
