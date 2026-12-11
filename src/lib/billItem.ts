export function splitBillItemName(nameSnapshot: string): { name: string; size: string | null } {
  const suffix = /\s+\(Size\s+([^()]+)\)\s*$/i.exec(nameSnapshot);
  const size = suffix?.[1].trim();

  if (suffix && size) {
    return { name: nameSnapshot.slice(0, suffix.index), size };
  }

  return { name: nameSnapshot, size: null };
}
