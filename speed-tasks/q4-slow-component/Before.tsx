import { useState } from "react";

/** Unnecessary re-renders: child receives inline onClick + object literal each render. */
export function SlowListBefore({ items }: { items: { id: number; label: string }[] }) {
  const [selected, setSelected] = useState<number | null>(null);

  return (
    <ul>
      {items.map((item) => (
        <li key={item.id}>
          <button
            type="button"
            onClick={() => setSelected(item.id)}
            style={{ fontWeight: selected === item.id ? 700 : 400 }}
          >
            {item.label}
          </button>
        </li>
      ))}
    </ul>
  );
}
