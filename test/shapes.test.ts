import { describe, it, expect } from 'vitest';
import { REQUEST_SHAPES } from '../src/catalog/shapes.generated.js';

/**
 * The three ways `scripts/shapes.ts` used to lose a handler's body, each pinned
 * by an operation that only comes back when that reading is right. Asserted on
 * the GENERATED catalog rather than on the parser, because the parser is only
 * interesting insofar as it reads THIS platform: a unit test over a fixture
 * would have passed on every one of these.
 */
describe('request shapes recovered from the handlers', () => {
  const shape = (id: string) => REQUEST_SHAPES[id];
  const names = (id: string) => (shape(id)?.fields ?? []).map((f) => f.name);

  // A case arm may list SEVERAL methods. `case http.MethodPatch, http.MethodPut:`
  // is how this platform spells "the same body either way", and matching only
  // the first name left the arm unrecognised — the trailing `:` never followed
  // it — so every decode inside belonged to no method.
  it('reads an arm that serves two methods at once', () => {
    // site/rest: `case http.MethodPatch, http.MethodPut:` — PUT is the SECOND name.
    // (roles moved to a swagger-described body in web_builder v1.0.437.)
    expect(names('put:/api/sites/{siteId}')).toEqual(expect.arrayContaining(['name', 'slug']));
  });

  // A doc block is not always above its function. products/rest stacks
  // handleProductLinks's block and handleProductBundles's together and then
  // declares the two functions in the OPPOSITE order, so walking up from a
  // function reached the block documenting the other one — which is worse than
  // a miss, because the wrong handler's decode becomes that route's body.
  it('attributes a doc block by the name it opens with, not by position', () => {
    expect(names('put:/api/sites/{siteId}/products/{productId}/categories')).toEqual(['categoryIds']);
  });

  // …and the shape that mis-attribution would have produced must NOT appear on
  // the neighbour it used to be credited to.
  it('leaves the neighbouring route alone', () => {
    expect(shape('get:/api/sites/{siteId}/products/{productId}/bundles')).toBeUndefined();
  });

  it('still reads a named struct, which is the commonest shape by far', () => {
    const p = names('post:/api/v1/products');
    expect(p.length).toBeGreaterThan(5);
    expect(p).toContain('variants');
  });

  // A field with a trailing `// comment` matched neither FIELD nor EMBED, so
  // `slug`, `parentId` and `position` were missing from every category body —
  // and a nested category could not be created from the call sheet.
  it('keeps a field that carries a trailing comment', () => {
    const c = names('post:/api/sites/{siteId}/product-categories');
    expect(c).toEqual(expect.arrayContaining(['name', 'slug', 'parentId', 'position']));
  });

  // `tickets/rest` passes the error code AFTER the target —
  // `decode(w, r, &b, invalidEvent)` — and anchoring on `&b)` lost every event
  // and ticket write.
  it('reads a decode whose target is not the last argument', () => {
    expect(names('post:/api/sites/{siteId}/events')).toContain('name');
  });

  // A one-line `func … { …; return a }` closes on its own line; scanning on
  // for the next column-0 `}` swallowed the handler below it. And the
  // `_ = json.Unmarshal(raw, &probe)` re-read beside the real parse is a probe,
  // not a second body. Both together had taken `POST /forms`.
  it('reads the form create body past a one-line func and a discarded probe', () => {
    expect(shape('post:/api/sites/{siteId}/forms')?.goType).toBe('forms.Form');
  });

  // The whole point of the table: a merchant operation an agent would otherwise
  // have to guess, and `sb_undo` cannot protect without.
  it('covers the great majority of write operations', () => {
    const total = Object.keys(REQUEST_SHAPES).length;
    expect(total).toBeGreaterThanOrEqual(158);
  });
});

describe('the segment arm: one POST handler switching on the route\'s own tail', () => {
  it('gives each domain action the body its own case arm decodes', () => {
    const f = (id: string) => REQUEST_SHAPES[id]?.fields.map((x) => x.name) ?? null;
    expect(f('post:/api/sites/{siteId}/domains/{id}/canonical')).toEqual(['canonical']);
    expect(f('post:/api/sites/{siteId}/domains/{id}/redirect')).toEqual(['redirectTo']);
    expect(f('post:/api/sites/{siteId}/domains/{id}/redirect-code')).toEqual(['redirectCode']);
  });

  it('says nothing for an arm that decodes nothing', () => {
    expect(REQUEST_SHAPES['post:/api/sites/{siteId}/domains/{id}/verify']).toBeUndefined();
    expect(REQUEST_SHAPES['post:/api/sites/{siteId}/domains/{id}/primary']).toBeUndefined();
  });
});

describe('the suffix arm: a route peeled off with strings.CutSuffix before the method switch', () => {
  it('gives each refund route refundRequest, and leaves the charge its own body', () => {
    const f = (id: string) => REQUEST_SHAPES[id]?.fields.map((x) => x.name) ?? null;
    expect(f('post:/api/sites/{siteId}/payment-transactions/{transactionId}/refund')).toEqual(['note']);
    expect(f('post:/api/sites/{siteId}/payment-transactions/{transactionId}/refund-via-gateway')).toEqual(['note']);
    expect(f('post:/api/sites/{siteId}/payment-transactions')).toEqual(['orderId', 'provider']);
  });
});
