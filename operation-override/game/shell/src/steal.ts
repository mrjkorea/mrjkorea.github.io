import stylesFile from "../content/steal-styles.json";

export type StealStyleId = "claws" | "rope" | "hook" | "teleport" | "net" | "sticky" | "scoop" | "bubble";

export type StealStyle = {
  label: string;
  held: string;
  action: string;
};

export type StealPlace = {
  n: number;
  id: string;
  folder: string;
  place: string;
  style: StealStyleId;
};

type StealFile = {
  format: string;
  order: StealStyleId[];
  styles: Record<StealStyleId, StealStyle>;
  places: StealPlace[];
};

const data = stylesFile as StealFile;

export function stealPlaces(): readonly StealPlace[] {
  return data.places;
}

export function stealStyle(id: StealStyleId): StealStyle {
  return data.styles[id];
}

export function stealForLesson(id: string): StealPlace & StealStyle {
  const place = data.places.find((item) => item.id === id) ?? data.places[0];
  return { ...place, ...data.styles[place.style] };
}
