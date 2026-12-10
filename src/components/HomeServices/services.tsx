import type { ReactNode } from "react";

import { BulbIcon, GamepadIcon, type IconComponent, PhoneIcon, RocketIcon } from "./icons";

/** Frame gradients, from the hero hexes' frame palette (see ServiceCard) */
export type FrameTone = "violet" | "magenta" | "cyan" | "sunset";

export interface Service {
  title: string;
  icon: IconComponent;
  tone: FrameTone;
  body: ReactNode;
}

export const SERVICES: Service[] = [
  {
    title: "Full-service PC/Console Game Development",
    icon: GamepadIcon,
    tone: "violet",
    body: (
      <>
        <strong>From concept to post-launch</strong>, we handle all phases of
        the game development process. Our services include full-cycle
        development, co-development, and work for hire, tailored to meet your
        specific needs.
      </>
    ),
  },
  {
    title: "Full-service Mobile Game Development",
    icon: PhoneIcon,
    tone: "magenta",
    body: (
      <>
        We have been supporting live service mobile games for the past four
        years, contributing to some of the world’s most successful mobile
        titles in every area of tech, art, design, product, liveops,
        production, and QA.
      </>
    ),
  },
  {
    title: "Creative Services",
    icon: BulbIcon,
    tone: "cyan",
    body: (
      <>
        With a passion for visual impact, Trick also provides a la carte
        creative services. We specialize in{" "}
        <strong>marketing asset creation, websites, motion graphics, UI/UX</strong>
        , and <strong>playable ads</strong>.
      </>
    ),
  },
  {
    title: "Software Development",
    icon: RocketIcon,
    tone: "sunset",
    body: (
      <>
        We can help with{" "}
        <strong>
          web development, mobile applications, virtual reality, augmented
          reality, cloud computing
        </strong>
        , and everything in between.
      </>
    ),
  },
];
