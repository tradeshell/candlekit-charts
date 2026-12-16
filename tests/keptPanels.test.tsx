// @vitest-environment jsdom
import { act, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createWorkspace } from "../src/workspace/WorkspaceManager";
import { FlexLayoutAdapter } from "../src/react/workspace/flexlayout/FlexLayoutAdapter";

const tab = (id: string) => ({ type: "tab", id, name: id, component: "probe", config: {} });
const tabset = (id: string, weight = 50) => ({ type: "tabset", weight, children: [tab(id)] });
const layout = (...children: object[]) => ({ global: {}, layout: { type: "row", children } });

describe("loading a layout", () => {
  const rect = HTMLElement.prototype.getBoundingClientRect;
  beforeAll(() => {
    (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
    (globalThis as Record<string, unknown>).ResizeObserver ??= class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
    // jsdom lays nothing out, and FlexLayout renders no tab without a size.
    HTMLElement.prototype.getBoundingClientRect = () => new DOMRect(0, 0, 800, 600);
  });
  afterAll(() => {
    HTMLElement.prototype.getBoundingClientRect = rect;
  });

  it("keeps the panels that stay mounted as others are added, moved, resized and removed", async () => {
    const mounts: string[] = [];
    const unmounts: string[] = [];
    function Probe({ instance }: { instance: { id: string } }) {
      useEffect(() => {
        mounts.push(instance.id);
        return () => void unmounts.push(instance.id);
      }, [instance.id]);
      return <div>{instance.id}</div>;
    }
    const workspace = createWorkspace({ id: "carry", initialLayout: layout(tabset("a", 100)) as never });
    workspace.registerPanel({ kind: "probe", displayName: "Probe", component: Probe, defaultConfig: () => ({}) } as never);
    const host = document.body.appendChild(document.createElement("div"));
    const root = createRoot(host);
    const settle = () => act(async () => void (await new Promise((resolve) => setTimeout(resolve, 50))));
    await act(async () => root.render(<FlexLayoutAdapter workspace={workspace} hideToolbar />));
    await settle();
    const load = async (next: object) => {
      await act(async () => workspace.importLayout({ ...(workspace.exportLayout() as object), tree: next }));
      await settle();
    };

    await load(layout(tabset("a"), tabset("b")));
    await load(layout(tabset("b", 30), tabset("a", 70)));
    expect(mounts).toEqual(["a", "b"]);
    expect(unmounts).toEqual([]);
    expect(host.textContent).toContain("a");
    expect(host.textContent).toContain("b");

    await load(layout(tabset("a", 100)));
    expect(mounts).toEqual(["a", "b"]);
    expect(unmounts).toEqual(["b"]);
    act(() => root.unmount());
  });
});
