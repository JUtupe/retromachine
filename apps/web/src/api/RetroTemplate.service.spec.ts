import { describe, expect, it } from "vitest";
import { findTemplateId, getRandomTemplate } from "./RetroTemplate.service";

describe("findTemplateId", () => {
  it("recognises the columns of a template", async () => {
    const { id, columns } = await getRandomTemplate();
    expect(findTemplateId(columns)).toBe(`${id}`);
  });

  it("calls anything that was changed custom", async () => {
    const { columns } = await getRandomTemplate();
    const [first, ...rest] = columns;
    expect(findTemplateId([{ name: "Confidential" }, ...rest])).toBe("custom");
    expect(findTemplateId([...rest, first])).toBe("custom");
    expect(findTemplateId(rest)).toBe("custom");
    expect(findTemplateId([])).toBe("custom");
  });
});
