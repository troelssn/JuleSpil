import "@testing-library/jest-dom/vitest";

// Behave like new browsers (Chrome 161+): scrollTo returns a Promise. An effect written
// as `useEffect(() => window.scrollTo(0, 0))` then hands React a Promise as its cleanup
// and crashes the page. That was the blank page on "Ret spil" (PR #4).
if (typeof window !== "undefined")
  window.scrollTo = (() =>
    Promise.resolve()) as unknown as typeof window.scrollTo;
