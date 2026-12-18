import type { CSSProperties } from "react";

// Covers are cut from the 3 x 4 collage the landing page already ships, so the mock-ups need no extra images.
const COLLAGE = "/assets/images/collage-hero.jpg";
export const ALBUMS = {
  arcane: { cell: 0, title: "Arcane: Season 2", artist: "Various Artists" },
  boygenius: { cell: 3, title: "the record", artist: "boygenius" },
  alps: { cell: 4, title: "Stranger in the Alps", artist: "Phoebe Bridgers" },
  oldDog: { cell: 6, title: "This Old Dog", artist: "Mac DeMarco" },
  carrie: { cell: 7, title: "Carrie & Lowell", artist: "Sufjan Stevens" },
  vampires: { cell: 8, title: "Modern Vampires of the City", artist: "Vampire Weekend" },
  batOutOfHell: { cell: 10, title: "Bat Out of Hell", artist: "Meat Loaf" },
  okComputer: { cell: 11, title: "OK Computer", artist: "Radiohead" },
} as const;
export type AlbumKey = keyof typeof ALBUMS;

export const coverStyle = (cell: number): CSSProperties => ({
  backgroundImage: `url(${COLLAGE})`,
  backgroundSize: "300% 400%",
  backgroundPosition: `${(cell % 3) * 50}% ${Math.floor(cell / 3) * (100 / 3)}%`,
});
