/** The 88x31 buttons pinned to the bulletin board, in order. Each has a picture at /8831/<name>.webp, raised edge included. */
type Button = { name: string; href: string; label?: string };

export const buttons: Button[] = [
  { name: 'kyle', href: 'https://kylehe.com/' },
  { name: 'njha', href: 'https://njha.dev/' },
  { name: 'albert', href: 'https://tam-albert.github.io/' },
  { name: 'skip', href: 'https://skip.house/' },
  { name: 'oliver', href: 'https://oliver.ni/', label: 'oliver.ni' },
  { name: 'yolkgirl', href: 'https://trinityjchung.com/' },
  { name: 'jaysa', href: 'https://jaysa.net/' },
  { name: 'adym', href: 'https://anna.dymchenko.com/' },
  { name: '8831', href: 'https://eightyeightthirty.one/' },
];
