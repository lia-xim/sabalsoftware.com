/**
 * @param {unknown} _request
 * @param {{ setHeader(name: string, value: string): void; status(code: number): { send(body: string): void } }} response
 */
export default function handler(_request, response) {
  response.setHeader('Content-Type', 'text/plain; charset=utf-8');
  response.setHeader('Cache-Control', 'public, max-age=0, s-maxage=86400');
  response.setHeader('X-Robots-Tag', 'noindex, nofollow');
  response.status(410).send('410 Gone\n\nThis unrelated or unsafe historical path has been deliberately retired.');
}
