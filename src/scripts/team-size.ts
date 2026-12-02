import type { PlayerRange } from "../lib/game-picker";

export function setupTeamSize(onChange: (range: PlayerRange | null) => void) {
  const field = document.querySelector<HTMLElement>("#team-size");
  if (!field) {
    onChange(null);
    return;
  }

  const stops = (field.dataset.stops ?? "1").split(",").map(Number);
  const last = stops.length - 1;
  const low = field.querySelector<HTMLInputElement>("#team-min")!;
  const high = field.querySelector<HTMLInputElement>("#team-max")!;
  const label = field.querySelector<HTMLOutputElement>("output")!;
  const reset = field.querySelector<HTMLButtonElement>("#team-reset")!;
  const number = new Intl.NumberFormat("en");

  const update = () => {
    const start = low.valueAsNumber;
    const end = high.valueAsNumber;
    const min = stops[start]!;
    const max = stops[end]!;
    const any = start === 0 && end === last;
    label.value = any ? "Any size" : min === max ? `${number.format(min)} players` : `${number.format(min)}–${number.format(max)} players`;
    low.setAttribute("aria-valuetext", `${number.format(min)} players`);
    high.setAttribute("aria-valuetext", `${number.format(max)} players`);
    field.style.setProperty("--range-start", `${100 * start / last}%`);
    field.style.setProperty("--range-end", `${100 * end / last}%`);
    field.toggleAttribute("data-overlap", end - start < last * 0.09);
    reset.disabled = any;
    onChange(any ? null : { min, max });
  };

  low.addEventListener("input", () => {
    low.valueAsNumber = Math.min(low.valueAsNumber, high.valueAsNumber);
    update();
  });
  high.addEventListener("input", () => {
    high.valueAsNumber = Math.max(low.valueAsNumber, high.valueAsNumber);
    update();
  });
  reset.addEventListener("click", () => {
    low.valueAsNumber = 0;
    high.valueAsNumber = last;
    update();
    low.focus();
  });
  if (last > 0) {
    field.hidden = false;
    update();
  } else {
    onChange(null);
  }
}
