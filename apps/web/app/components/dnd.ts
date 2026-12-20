// What is being dragged: a unit already on the board, a champion from the pool, or an item
export type DragPayload =
  | { kind: "unit"; uid: string }
  | { kind: "champion"; championId: string }
  | { kind: "item"; itemId: string };

const TYPE = "application/x-tftalent";

export function startDrag(e: React.DragEvent, payload: DragPayload) {
  e.dataTransfer.setData(TYPE, JSON.stringify(payload));
  e.dataTransfer.effectAllowed = "move";
}

export function readDrop(e: React.DragEvent): DragPayload | null {
  const raw = e.dataTransfer.getData(TYPE);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as DragPayload;
  } catch {
    return null;
  }
}

// Lets a drop happen on this element
export function allowDrop(e: React.DragEvent) {
  if (e.dataTransfer.types.includes(TYPE)) e.preventDefault();
}
