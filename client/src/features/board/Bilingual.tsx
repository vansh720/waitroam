type BilingualProps = { en: string; hi: string };

/** The TV is for everyone in the room, so it shows both languages side by side. */
export function Bilingual({ en, hi }: BilingualProps) {
  return (
    <>
      {en} <span className="opacity-50">/</span> <span lang="hi">{hi}</span>
    </>
  );
}
