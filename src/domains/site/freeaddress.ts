/**
 * A shop's free address is a PATH on one shared host (`https://shops.example/<slug>`);
 * only an own domain is a host of its own. Two facts follow, and both live here.
 */

/**
 * The shop's address, path included, out of its page preview link
 * (`<address>/_wb/preview?t=…`, web_builder `storefront.PreviewURL`). `URL.origin`
 * drops the path, and with it which shop on a shared host this is.
 */
export function shopAddress(previewLink: string): string {
  const u = new URL(previewLink);
  return u.origin + u.pathname.replace(/\/_wb\/preview$/, '');
}

/**
 * On the shared host with no domain of its own: the platform writes the preview
 * link by the same rule as the public address (`absoluteOrigin`: own primary
 * domain, else the path on the shared host), and only the shared one has a path.
 * A stack with no base domain sends a root-relative link, which has none.
 */
export function onSharedHost(previewLink: string): boolean {
  return new URL(shopAddress(previewLink)).pathname !== '/';
}

/** Stripped on the shared host (web_builder `render.WithoutMerchantCode`). */
export function ownDomainOnly(type: string | undefined, specials?: Record<string, unknown>): boolean {
  return type === 'custom-code' || type === 'code-component' || !!(specials?.appBlockRef || specials?.appBlockId);
}

export const FREE_ADDRESS_FIX = 'add an own domain, or use native elements';
