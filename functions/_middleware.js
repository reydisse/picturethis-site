// The site moved to picturethisproduction.org. Every request to the old domain (or to www)
// gets a permanent redirect to the same path on the new domain. Other hosts, such as the
// *.pages.dev preview addresses, are served as usual.
const CANONICAL = 'picturethisproduction.org';
const REDIRECT_HOSTS = new Set([
  'picturethis-production.com',
  'www.picturethis-production.com',
  'www.picturethisproduction.org',
]);

export async function onRequest({ request, next }) {
  const url = new URL(request.url);
  if (REDIRECT_HOSTS.has(url.hostname)) {
    url.hostname = CANONICAL;
    url.protocol = 'https:';
    url.port = '';
    return Response.redirect(url.toString(), 301);
  }
  return next();
}
