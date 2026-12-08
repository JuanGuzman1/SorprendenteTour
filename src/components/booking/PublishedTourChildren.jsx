import React from "react";

export function childBands(tour) {
  const bands = [];
  if (tour.childUnit) bands.push({ key: "childQuantity", unit: tour.childUnit, cents: tour.childCents, id: "children" });
  if (tour.freeChildUnit) bands.push({ key: "freeChildQuantity", unit: tour.freeChildUnit, cents: 0, id: "free-children" });
  return bands;
}

export function clampChildCounts(tour, quantity, counts) {
  let remaining = Math.max(0, Math.min(Math.floor(quantity), tour.maxGroup) - tour.minStandard);
  return Object.fromEntries(childBands(tour).map(({ key }) => {
    const count = Math.min(counts[key] ?? 0, remaining);
    remaining -= count;
    return [key, count];
  }));
}

export default function PublishedTourChildren({ tour, quantity, counts, setCounts, fieldPrefix }) {
  const selected = Object.values(counts).reduce((sum, count) => sum + count, 0);
  return childBands(tour).map(({ key, unit, id }) => {
    const value = counts[key] ?? 0;
    const max = Math.max(0, Math.min(quantity, tour.maxGroup) - tour.minStandard - selected + value);
    return <label key={key} htmlFor={`${fieldPrefix}-${id}`}>
      Niñas y niños de {unit}
      <select id={`${fieldPrefix}-${id}`} value={value} onChange={event => setCounts({ ...counts, [key]: Number(event.target.value) })}>
        {Array.from({ length: max + 1 }, (_, index) => <option key={index}>{index}</option>)}
      </select>
    </label>;
  });
}
