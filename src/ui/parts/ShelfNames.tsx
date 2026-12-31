/** The names of the shelves of one part of the box, of which one is open. */
export function ShelfNames({ about, names, open, onOpen, across }: { about: string; names: readonly string[]; open: number; onOpen(at: number): void; across: number }) {
  return (
    <div className="shelf-names" role="tablist" aria-label={about} style={{ gridTemplateColumns: `repeat(${across}, 1fr)` }}>
      {names.map((name, i) => (
        <button key={i} role="tab" aria-selected={i === open} onClick={() => onOpen(i)}>
          {name}
        </button>
      ))}
    </div>
  );
}
