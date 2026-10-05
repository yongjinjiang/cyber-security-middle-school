// Renders `backtick` spans as <code> chips, so commands stand out in prose.
export function Rich({ text }: { text: string }) {
  return (
    <>
      {text
        .split("`")
        .map((part, i) => (i % 2 ? <code key={i}>{part}</code> : part))}
    </>
  );
}
