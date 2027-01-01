import { validate } from "class-validator";
import { OrganizationRequest } from "shared/model/organization/organization.request";
import { MAX_TEAM_SLUG_LENGTH, toSlug } from "shared/model/slug";
import { TeamRequest } from "shared/model/team/team.request";
import { pickTeamSlug } from "./team-slug";

describe("toSlug", () => {
  it.each([
    ["Zespół Łódź", "zespol-lodz"],
    ["Zażółć gęślą jaźń", "zazolc-gesla-jazn"],
    ["  R&D -- Team #2! ", "r-d-team-2"],
    ["Straße Ærø", "strasse-aero"],
    ["🚀", ""],
  ])("writes %j as %j", (name, slug) => {
    expect(toSlug(name, 60)).toBe(slug);
  });

  it("does not end with a hyphen when it is cut", () => {
    expect(toSlug("abc def", 4)).toBe("abc");
  });
});

describe("pickTeamSlug", () => {
  it("adds the first free number to a taken slug", () => {
    expect(pickTeamSlug("Frontend", new Set())).toBe("frontend");
    expect(pickTeamSlug("Frontend", new Set(["frontend", "frontend-2"]))).toBe(
      "frontend-3",
    );
  });

  it("does not use an address of a screen", () => {
    expect(pickTeamSlug("Create", new Set())).toBe("create-2");
  });

  it("has a slug for a name without letters", () => {
    expect(pickTeamSlug("🚀", new Set(["team"]))).toBe("team-2");
  });

  it("keeps the limit together with the number", () => {
    const name = "a".repeat(100);
    const first = pickTeamSlug(name, new Set());
    const second = pickTeamSlug(name, new Set([first]));
    expect(first).toHaveLength(MAX_TEAM_SLUG_LENGTH);
    expect(second).toHaveLength(MAX_TEAM_SLUG_LENGTH);
    expect(second).toMatch(/a-2$/);
  });
});

describe("slugs in requests", () => {
  const invalid = async (request: object) =>
    (await validate(request)).map(({ property }) => property);

  it.each([
    "nordwind",
    "studio-piksel",
    "a1b",
    "retro-fani",
  ])("accepts the organization %j", async (slug) => {
    await expect(
      invalid(Object.assign(new OrganizationRequest(), { name: "Name", slug })),
    ).resolves.toEqual([]);
  });

  it.each([
    "www",
    "api",
    "mta-sts",
    "retromachine",
    "retromachina-pomoc",
    "retro-machine",
    "ab",
    "Nordwind",
    "nord.wind",
    "-nord",
    "nord-",
    "xn--nord",
    "łódź",
    "a".repeat(41),
    "nordwind\n",
    undefined,
  ])("refuses the organization %j", async (slug) => {
    await expect(
      invalid(Object.assign(new OrganizationRequest(), { name: "Name", slug })),
    ).resolves.toEqual(["slug"]);
  });

  it.each([
    ["hr", []],
    [undefined, []],
    ["create", ["slug"]],
    ["", ["slug"]],
    ["a/b", ["slug"]],
  ])("checks the team %j", async (slug, expected) => {
    await expect(
      invalid(Object.assign(new TeamRequest(), { name: "Name", slug })),
    ).resolves.toEqual(expected);
  });
});
