import { memo, useCallback, useState } from "react";

const Row = memo(function Row({
  item,
  selected,
  onSelect,
}: {
  item: { id: number; label: string };
  selected: boolean;
  onSelect: (id: number) => void;
}) {
  const onClick = useCallback(() => onSelect(item.id), [item.id, onSelect]);
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        className={selected ? "font-bold" : ""}
        style={{ fontWeight: selected ? 700 : 400 }}
      >
        {item.label}
      </button>
    </li>
  );
});

export function SlowListAfter({ items }: { items: { id: number; label: string }[] }) {
  const [selected, setSelected] = useState<number | null>(null);
  const onSelect = useCallback((id: number) => setSelected(id), []);

  return (
    <ul>
      {items.map((item) => (
        <Row key={item.id} item={item} selected={selected === item.id} onSelect={onSelect} />
      ))}
    </ul>
  );
}
