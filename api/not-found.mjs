/**
 * @param {unknown} _request
 * @param {{ setHeader(name: string, value: string): void; status(code: number): { send(body: string): void } }} response
 */
export default function handler(_request, response) {
  response.setHeader('Content-Type', 'text/plain; charset=utf-8');
  response.setHeader('Cache-Control', 'public, max-age=0, s-maxage=86400');
  response.setHeader('X-Robots-Tag', 'noindex, nofollow');
  response.status(404).send('404 Not Found\n\nNo reviewed and rights-cleared replacement is published at this historical path.');
}
