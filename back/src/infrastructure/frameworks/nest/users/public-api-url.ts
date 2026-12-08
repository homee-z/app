// Adresse publique du back (ex. https://api.home-ez.app), utilisée pour
// construire l'URL des photos de profil. On ne se fie pas au header Host
// de la requête : il peut être falsifié, et derrière nginx le protocole vu
// par Express est http, ce qui donnerait des liens bloqués en https.
export function publicApiUrl(env: NodeJS.ProcessEnv = process.env): string {
  const url = env.PUBLIC_API_URL || `http://localhost:${env.PORT ?? 3001}`;
  return url.replace(/\/+$/, '');
}
