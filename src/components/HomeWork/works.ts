export type WorkCategory =
  | "Mobile Game Development"
  | "Web Game Development"
  | "PC/Console Game Development";

export interface Work {
  title: string;
  category: WorkCategory;
  image: string;
}

/*
 * Placeholder content until the portfolio comes from Sanity: the three
 * real case studies plus generic titles reusing their art, so the carousel
 * has enough cards to scroll.
 */
export const WORKS: Work[] = [
  {
    title: "Monopoly GO!",
    category: "Mobile Game Development",
    image: "/images/case-studies/monopoly-go.png",
  },
  {
    title: "The Wolf Among Us 2",
    category: "PC/Console Game Development",
    image: "/images/case-studies/wolf-among-us-2.png",
  },
  {
    title: "Stumble Guys",
    category: "Mobile Game Development",
    image: "/images/case-studies/stumble-guys.png",
  },
  {
    title: "Arcade Rush",
    category: "Web Game Development",
    image: "/images/case-studies/monopoly-go.png",
  },
  {
    title: "Hollow Crown",
    category: "PC/Console Game Development",
    image: "/images/case-studies/wolf-among-us-2.png",
  },
  {
    title: "Party Blitz",
    category: "Web Game Development",
    image: "/images/case-studies/stumble-guys.png",
  },
];
