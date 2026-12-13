// Keep links shared before the public pages were separated usable.
const LEGACY_DESTINATIONS = Object.freeze({
  '#overview': 'overview/',
  '#types': 'types/',
  '#programs': 'programs/',
  '#research': 'research/',
  '#guide': 'about/#guide',
  '#contact': 'contact/#contact',
  '#institutions': 'about/'
});

export function legacyPublicDestination(hash, search = '') {
  const destination = LEGACY_DESTINATIONS[hash];
  if (!destination) return null;
  const [path, anchor] = destination.split('#');
  return `./${path}${search}${anchor ? '#' + anchor : ''}`;
}
