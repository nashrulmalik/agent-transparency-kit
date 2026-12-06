/**
 * Wraps a left-to-right run (a product name, an email address, a code) in the
 * Unicode isolates LRI … PDI, the plain-text equivalent of <bdi>, so it can sit
 * inside right-to-left text in a string prop. Without it, punctuation next to
 * the run takes the surrounding direction: "Example Power Co." shows as
 * ".Example Power Co" in Arabic.
 */
export const ltr = (text: string) => `\u2066${text}\u2069`;
