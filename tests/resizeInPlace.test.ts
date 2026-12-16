// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { Model, type IJsonModel } from "flexlayout-react";
import { resizeInPlace } from "../src/react/workspace/flexlayout/resizeInPlace";

const tabset = (id: string, weight: number) => ({
  type: "tabset",
  weight,
  children: [{ type: "tab", id, name: id, component: "chart" }],
});
const model = (...children: object[]) =>
  Model.fromJson({ global: {}, layout: { type: "row", children } } as unknown as IJsonModel);
const weights = (m: Model) => (m.toJson().layout.children ?? []).map((c) => c.weight);

describe("resizeInPlace", () => {
  it("gives the live layout the new sizes", () => {
    const live = model(tabset("a", 50), tabset("b", 50));
    expect(resizeInPlace(live, model(tabset("a", 70), tabset("b", 30)))).toBe(true);
    expect(weights(live)).toEqual([70, 30]);
  });

  it("leaves a layout with other charts to be rebuilt", () => {
    const live = model(tabset("a", 50), tabset("b", 50));
    expect(resizeInPlace(live, model(tabset("a", 70), tabset("c", 30)))).toBe(false);
    expect(weights(live)).toEqual([50, 50]);
  });
});
