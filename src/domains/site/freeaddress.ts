/**
 * A shop's address can be a PATH on one shared host (`https://shops.example/<slug>`),
 * not only a host of its own. Two facts follow, and both live here.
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
 * Only a shop on the shared host with no domain of its own: the platform sends
 * `freeUrl` for that host alone, and `publicUrl` is the address in force.
 */
export function onFreeAddressOnly(site: { publicUrl?: unknown; freeUrl?: unknown } | undefined): boolean {
  return !!site?.freeUrl && site.publicUrl === site.freeUrl;
}

/** Stripped on the shared host (web_builder `render.WithoutMerchantCode`). */
export function ownDomainOnly(type: string | undefined, specials?: Record<string, unknown>): boolean {
  return type === 'custom-code' || type === 'code-component' || !!(specials?.appBlockRef || specials?.appBlockId);
}

export const FREE_ADDRESS_FIX = 'add an own domain, or use native elements';
