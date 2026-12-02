import { seededGameIndex } from "../lib/game-picker";

export function setupGamePicker(cards: HTMLElement[]) {
  const picker = document.querySelector<HTMLElement>("#game-picker")!;
  const rollButton = picker.querySelector<HTMLButtonElement>("#picker-roll")!;
  const pool = picker.querySelector<HTMLElement>("#picker-pool")!;
  const dialog = document.querySelector<HTMLDialogElement>("#pick-dialog")!;
  const title = dialog.querySelector<HTMLElement>("#pick-title")!;
  const close = dialog.querySelector<HTMLButtonElement>(".pick-close")!;
  const rolling = dialog.querySelector<HTMLElement>(".pick-rolling")!;
  const die = rolling.querySelector<HTMLElement>(".die")!;
  const progress = rolling.querySelector<HTMLElement>("#pick-progress")!;
  const result = dialog.querySelector<HTMLElement>(".pick-result")!;
  const name = result.querySelector<HTMLElement>("h3")!;
  const status = result.querySelector<HTMLElement>(".pick-status")!;
  const hof = result.querySelector<HTMLElement>(".pick-hof")!;
  const meta = result.querySelector<HTMLElement>(".pick-meta")!;
  const description = result.querySelector<HTMLElement>(".pick-description")!;
  const play = result.querySelector<HTMLAnchorElement>("a.go")!;
  const again = result.querySelector<HTMLButtonElement>(".pick-again")!;
  const frame = result.querySelector<HTMLElement>(".pick-frame")!;
  const noMedia = result.querySelector<HTMLElement>(".pick-no-media")!;
  const caption = result.querySelector<HTMLElement>(".pick-caption")!;
  const mediaLabel = caption.querySelector<HTMLElement>("span")!;
  const toggle = caption.querySelector<HTMLButtonElement>(".pick-toggle")!;
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");

  let playable: HTMLElement[] = [];
  let animation: Animation | undefined;
  let winner: HTMLElement | undefined;
  let media: HTMLImageElement | undefined;

  function showMedia(animate: boolean) {
    media?.remove();
    media = undefined;
    noMedia.hidden = false;
    caption.hidden = true;
    if (!winner) return;

    const gif = winner.dataset.gameplayGif;
    const artwork = winner.querySelector<HTMLImageElement>(".art img")?.getAttribute("src");
    const playing = animate && Boolean(gif);
    const url = playing ? gif : artwork;
    toggle.hidden = !gif;
    toggle.textContent = playing ? "Pause GIF" : "Play GIF";
    caption.hidden = !url && !gif;
    mediaLabel.textContent = url ? (playing ? "Gameplay GIF" : "Game artwork") : "";
    if (!url) return;

    const image = new Image();
    media = image;
    image.alt = playing ? `${name.textContent} gameplay` : `${name.textContent} artwork`;
    image.referrerPolicy = "no-referrer";
    image.decoding = "async";
    image.hidden = true;
    image.addEventListener("load", () => {
      if (media !== image) return;
      image.hidden = false;
      noMedia.hidden = true;
    }, { once: true });
    image.addEventListener("error", () => {
      if (media !== image) return;
      if (playing) {
        showMedia(false);
        toggle.hidden = true;
        caption.hidden = !artwork;
      } else {
        mediaLabel.textContent = "";
        caption.hidden = toggle.hidden;
      }
    }, { once: true });
    frame.append(image);
    image.src = url;
  }

  function reveal(card: HTMLElement) {
    winner = card;
    name.textContent = card.querySelector("h3")?.textContent ?? "";
    status.textContent = card.querySelector(".st")?.textContent ?? "";
    status.className = `pick-status st-${card.dataset.status}`;
    hof.hidden = !card.closest("#hof");
    meta.textContent = [card.querySelector(".pp")?.textContent?.trim(), card.querySelector(".plat")?.textContent?.trim()]
      .filter(Boolean).join(" · ");
    description.textContent = card.querySelector(".in p")?.textContent ?? "";
    play.href = card.querySelector<HTMLAnchorElement>("a.go")!.href;
    again.hidden = playable.length < 2;
    title.textContent = "Your team’s pick";
    rolling.hidden = true;
    progress.textContent = "";
    result.hidden = false;
    showMedia(!motion.matches);
    if (!motion.matches) {
      result.animate([{ opacity: 0, transform: "translateY(12px) scale(.98)" }, { opacity: 1, transform: "none" }], {
        duration: 260, easing: "ease-out",
      });
    }
    name.focus();
  }

  async function roll() {
    if (animation || playable.length === 0) return;
    const random = crypto.getRandomValues(new Uint32Array(2));
    const selected = playable[seededGameIndex(playable.length, random[0]!)]!;
    const face = random[1]! % 6;
    const x = [0, -90, 0, 0, 90, 0][face]!;
    const y = [180, 0, 90, -90, 0, 0][face]!;
    winner = undefined;
    media?.remove();
    media = undefined;
    title.textContent = "Roll the dice";
    result.hidden = true;
    rolling.hidden = false;
    progress.textContent = `Rolling from ${playable.length} ${playable.length === 1 ? "game" : "games"}…`;
    if (!dialog.open) dialog.showModal();
    close.focus();

    if (!motion.matches) {
      // Keep the transform order consistent so the browser interpolates both spin axes throughout the toss.
      const rest = getComputedStyle(die).getPropertyValue("--die-rest").trim();
      const rollAnimation = die.animate([
        { transform: rest },
        { transform: "translateY(-26px) rotateZ(-18deg) rotateX(73deg) rotateY(52deg)", offset: 0.22 },
        { transform: "translateY(-34px) rotateZ(8deg) rotateX(153deg) rotateY(151deg)", offset: 0.39 },
        { transform: "translateY(-11px) rotateZ(24deg) rotateX(279deg) rotateY(288deg)", offset: 0.56 },
        { transform: "translateY(5px) rotateZ(-9deg) rotateX(432deg) rotateY(419deg)", offset: 0.73 },
        { transform: "translateY(-11px) rotateZ(12deg) rotateX(550deg) rotateY(536deg)", offset: 0.88, easing: "ease-out" },
        { transform: `translateY(0px) rotateZ(-9deg) rotateX(${693 + x}deg) rotateY(${684 + y}deg)` },
      ], { duration: 1520, fill: "forwards" });
      animation = rollAnimation;
      try {
        await rollAnimation.finished;
      } catch {
        return;
      }
      animation = undefined;
      rollAnimation.cancel();
    }
    if (dialog.open) reveal(selected);
  }

  rollButton.addEventListener("click", roll);
  again.addEventListener("click", roll);
  close.addEventListener("click", () => dialog.close());
  toggle.addEventListener("click", () => showMedia(toggle.textContent === "Play GIF"));
  motion.addEventListener("change", () => {
    if (motion.matches && dialog.open && winner) showMedia(false);
  });
  dialog.addEventListener("close", () => {
    animation?.cancel();
    animation = undefined;
    winner = undefined;
    media?.remove();
    media = undefined;
  });
  picker.hidden = false;

  return () => {
    playable = cards.filter((card) => !card.hidden && card.querySelector("a.go"));
    const count = playable.length;
    pool.textContent = count ? `${count} playable ${count === 1 ? "match" : "matches"} in your filters` : "No playable matches";
    rollButton.disabled = count === 0;
  };
}
