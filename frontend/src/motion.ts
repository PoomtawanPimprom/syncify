import { CSSProperties } from "react";

/** Gives a list item its place in the staggered entrance of .motion-rise. */
export const stagger = (index: number) => ({ "--i": index } as CSSProperties);
