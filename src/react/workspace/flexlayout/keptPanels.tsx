import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { Model, TabNode } from "flexlayout-react";

/**
 * FlexLayout mounts everything anew when it is given another model, which loading a layout does: every panel would go
 * blank, read its data again and lose its zoom. So panels are rendered here, outside FlexLayout, each into an element
 * of its own, and the layout holds only a slot that the element is moved into. A panel stays mounted for as long as
 * the model has its tab, however the layout around it changes.
 */
export function useKeptPanels(model: Model | null, render: (node: TabNode) => ReactNode) {
  const elements = useRef(new Map<string, HTMLElement>());
  const [, setShown] = useState(0);

  const elementFor = useCallback((id: string, owner: Document) => {
    let element = elements.current.get(id);
    // A panel detached into its own window starts again there: one element cannot serve two documents.
    if (!element || element.ownerDocument !== owner) {
      element = owner.createElement("div");
      element.style.width = element.style.height = "100%";
      elements.current.set(id, element);
      // A tab shown for the first time: its panel is rendered from now on.
      setShown((n) => n + 1);
    }
    return element;
  }, []);

  const slot = useCallback((node: TabNode) => <PanelSlot id={node.getId()} elementFor={elementFor} />, [elementFor]);

  const tabs = new Map<string, TabNode>();
  model?.visitNodes((node) => {
    if (node.getType() === "tab") tabs.set(node.getId(), node as TabNode);
  });
  // Forget the panels whose tab has gone.
  for (const id of elements.current.keys()) if (model && !tabs.has(id)) elements.current.delete(id);

  const panels = [...elements.current].flatMap(([id, element]) => {
    const node = tabs.get(id);
    return node ? [createPortal(render(node), element, id)] : [];
  });
  return { slot, panels };
}

function PanelSlot({ id, elementFor }: { id: string; elementFor: (id: string, owner: Document) => HTMLElement }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const slot = ref.current;
    if (slot) slot.appendChild(elementFor(id, slot.ownerDocument));
  }, [id, elementFor]);
  return <div ref={ref} style={{ width: "100%", height: "100%", minHeight: 0 }} />;
}
