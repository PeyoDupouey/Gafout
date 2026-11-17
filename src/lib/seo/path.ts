/**
 * Adresse publique d'une page à partir de son chemin de build.
 * Les pages sont générées en fichiers (alternatives/gmail.html) mais servies sans extension
 * (/alternatives/gmail) : c'est cette adresse qui va dans le canonical et les données structurées.
 */
export function publicPath(pathname: string): string {
  const clean = pathname.replace(/(\/index)?\.html$/, '');
  return clean === '' ? '/' : clean;
}
