import { Actions, type Model } from "flexlayout-react";

/** A layout's JSON without what a resize changes, and without the ids FlexLayout makes up for rows and tabsets. */
function shape(json: unknown): string {
  return JSON.stringify(json, function (this: { type?: string }, key, value) {
    if (key === "weight") return undefined;
    if (key === "id" && this.type !== "tab") return undefined;
    return value;
  });
}

type Json = { id?: string; type?: string; weight?: number; children?: Json[] };

/**
 * Gives `model` the pane sizes of `next` when nothing else differs between them. Returns false, leaving `model` as it
 * is, when something does.
 */
export function resizeInPlace(model: Model, next: Model): boolean {
  const from = model.toJson();
  const to = next.toJson();
  if (shape(from) !== shape(to)) return false;
  const rows: { id: string; weights: number[] }[] = [];
  const visit = (mine: Json, theirs: Json, id: string) => {
    const children = theirs.children;
    if (!children || mine.type === "tabset") return;
    const weights = children.map((c) => c.weight ?? 100);
    if (mine.children!.some((c, i) => (c.weight ?? 100) !== weights[i])) rows.push({ id, weights });
    mine.children!.forEach((c, i) => visit(c, children[i]!, c.id!));
  };
  visit(from.layout as Json, to.layout as Json, (from.layout as Json).id!);
  for (const row of rows) model.doAction(Actions.adjustWeights(row.id, row.weights));
  return true;
}
