import {beforeEach, describe, expect, it, jest} from '@jest/globals';

interface HttpRequest {
  url: string;
  followRedirects?: boolean;
  queryParams?: Record<string, string>;
}

type Respond = (params: HttpRequest) => unknown;
type Params = Record<string, string | string[]>;

interface HttpResponse {
  status: number;
  body: string;
  contentType?: string;
  headers: Record<string, string>;
}

interface Loaded {
  GET(request: {params: Params; path?: string}): HttpResponse;
  fetchCityList(country: string): string[];
  flagResponse(country: string): HttpResponse;
  extensions(graphQL: unknown): {
    creationCallbacks: Record<string, (params: unknown) => void>;
    resolvers: Record<string, Record<string, (env: unknown) => unknown>>;
  };
}

const SELECTOR = '/admin/extensions/countries/countries';
const SHARED = '/lib/countries';
const STEPS = '../../steps';
const PERSON_DATA = 'com_example_tutorial_customselector_Person_Data';

const countries = ['France', 'Iceland', 'Norway', 'Portugal', 'United States'];
const ok = (data: unknown) => ({status: 200, body: JSON.stringify({error: false, data})});
const countryResponse = () => ok(countries.map(name => ({name})));
const graphQL = {GraphQLString: 'String', list: (type: unknown) => [type], reference: (type: unknown) => type};

function application(respond: Respond, steps: Record<string, string> = {}) {
  jest.resetModules();
  [SELECTOR, SHARED].forEach(path => jest.dontMock(path));
  const calls: HttpRequest[] = [];
  const caches: Map<string, unknown>[] = [];
  jest.doMock('/lib/http-client', () => ({
    request(params: HttpRequest) {
      if (!params.url.endsWith('/flag/images')) calls.push(params);
      return respond(params);
    },
  }), {virtual: true});
  jest.doMock('/lib/cache', () => ({
    newCache({size}: {size: number}) {
      const values = new Map<string, unknown>();
      caches.push(values);
      return {
        get(key: string, fetcher: () => unknown) {
          if (values.has(key)) return values.get(key);
          const value = fetcher();
          if (values.size >= size) values.delete(values.keys().next().value as string);
          values.set(key, value);
          return value;
        },
      };
    },
  }), {virtual: true});
  Object.keys(steps).forEach(path => jest.doMock(path, () => jest.requireActual(`${STEPS}/${steps[path]}${path}`)));
  const load = (path: string) => require(path) as Loaded;
  return {
    load, calls, caches,
    select(params: Params = {}) {
      const response = load(SELECTOR).GET({params, path: '/admin/extension/countries'});
      return {...response, body: JSON.parse(response.body)};
    },
  };
}

beforeEach(() => {
  jest.spyOn(log, 'error').mockImplementation(() => undefined);
});

describe('country selector', () => {
  it('searches case-insensitively and reports the full match count when paginating', () => {
    const app = application(countryResponse);
    expect(app.select({query: 'AN', start: '1', count: '1'}).body).toEqual({
      hits: [{id: 'Iceland', displayName: 'Iceland'}], count: 1, total: 2,
    });
    expect(app.select({start: '99'}).body).toEqual({hits: [], count: 0, total: 5});
    expect(app.calls).toHaveLength(1);
  });

  it('resolves saved selections by ID independently of search and pagination', () => {
    const app = application(countryResponse);
    expect(app.select({ids: 'Portugal', start: '20', count: '0', query: 'Norway'}).body)
      .toEqual({hits: [{id: 'Portugal', displayName: 'Portugal'}], count: 1, total: 1});
    expect(app.select({ids: ['Norway', 'missing', 'France']}).body.hits.map((hit: {id: string}) => hit.id))
      .toEqual(['France', 'Norway']);
  });

  it('handles zero, invalid values, repeated parameters, and an upper bound when paginating', () => {
    const app = application(() => ok(Array.from({length: 150}, (_, i) => ({name: 'Country ' + i}))));
    expect(app.select({count: '0'}).body.count).toBe(0);
    expect(app.select({start: '-1', count: 'bad'}).body.count).toBe(20);
    expect(app.select({count: '999999'}).body.count).toBe(100);
    expect(app.select({query: ['Country 149'], count: ['1']}).body.hits[0].id).toBe('Country 149');
  });

  it.each([
    ['HTTP failure', {status: 503, body: 'Unavailable'}],
    ['invalid JSON', {status: 200, body: '<html>Unavailable</html>'}],
    ['API error', {status: 200, body: JSON.stringify({error: true, data: []})}],
    ['missing data', {status: 200, body: JSON.stringify({error: false})}],
    ['invalid country', ok([{name: null}])],
  ])('returns a controlled error on %s and does not cache it', (_name, response) => {
    let fail = true;
    const app = application(() => fail ? response : countryResponse());
    expect(app.select().status).toBe(502);
    fail = false;
    expect(app.select().body.total).toBe(5);
    expect(app.calls).toHaveLength(2);
  });
});

describe('shared API module', () => {
  it('keeps country and city caches from evicting each other', () => {
    const app = application(params => params.url.endsWith('/iso') ? countryResponse() : ok(['Oslo']));
    const lib = app.load(SHARED);
    app.select();
    lib.fetchCityList('Norway');
    lib.fetchCityList('France');
    lib.fetchCityList('Norway');
    app.select();
    expect(app.calls).toHaveLength(3);
    expect(app.calls[1].queryParams?.country).toBe('Norway');
  });

  it('rejects invalid city responses without caching', () => {
    const app = application(() => ok([42]));
    expect(() => app.load(SHARED).fetchCityList('Norway')).toThrow(/invalid city/);
    expect(app.caches[1].size).toBe(0);
  });
});

describe('GraphQL extension', () => {
  it('registers app-specific types and resolves cities only on demand', () => {
    const app = application(() => ok(['Oslo']));
    const extension = app.load('/guillotine/guillotine').extensions(graphQL);
    const prefix = 'com_example_tutorial_customselector_';
    let fields: Record<string, {type: unknown}> = {};
    extension.creationCallbacks[PERSON_DATA]({addFields(value: typeof fields) { fields = value; }});
    expect(fields.countryDetails.type).toBe(prefix + 'CountryDetails');
    const resolve = extension.resolvers[PERSON_DATA].countryDetails;
    expect(resolve({source: {}})).toBeNull();
    expect(app.calls).toHaveLength(0);
    expect(resolve({source: {country: 'Norway'}})).toEqual({country: 'Norway', cities: ['Oslo']});
  });
});

describe('flags', () => {
  const flagList = (flag: string) => ok([{name: 'Norway', flag}]);

  it('use the permitted host and accompany search and saved selections', () => {
    const app = application(params => params.url.endsWith('/flag/images')
      ? ok([{name: 'Norway', flag: 'https://upload.wikimedia.org/wikipedia/commons/d/d9/Flag_of_Norway.svg'},
        {name: 'France', flag: 'https://upload.wikimedia.org.evil.example/flag.svg'}])
      : countryResponse());
    expect(app.select({query: 'nor'}).body.hits[0].iconUrl).toBe('/admin/extension/countries?flag=Norway');
    expect(app.select({ids: 'Norway', start: '99'}).body.hits[0].displayName).toBe('Norway');
    expect(app.select({ids: 'France'}).body.hits[0].iconUrl).toBeUndefined();
  });

  it('leave country selection functional when the flag API fails', () => {
    const app = application(params => params.url.endsWith('/flag/images')
      ? {status: 503, body: 'Unavailable'} : countryResponse());
    expect(app.select({ids: 'Norway'}).status).toBe(200);
    expect(app.select({ids: 'Norway'}).body.hits[0].iconUrl).toBeUndefined();
  });

  it('are proxied by country name as SVG without following redirects', () => {
    const app = application(params => params.url.endsWith('/flag/images')
      ? flagList('https://upload.wikimedia.org/norway.svg')
      : {status: 200, contentType: 'image/svg+xml', bodyStream: '<svg/>'});
    const response = app.load(SELECTOR).GET({params: {flag: 'Norway'}});
    expect(response.status).toBe(200);
    expect(response.body).toBe('<svg/>');
    expect(response.contentType).toBe('image/svg+xml');
    expect(response.headers['Cache-Control']).toBe('private, max-age=31536000');
    expect(app.calls[0].followRedirects).toBe(false);
    const missing = app.load('/lib/flags').flagResponse('https://example.com');
    expect(missing.status).toBe(404);
    expect(missing.headers['Cache-Control']).toBe('no-store');
    expect(app.calls).toHaveLength(1);
  });

  it.each([
    ['redirects', {status: 302, contentType: 'image/svg+xml', body: ''}],
    ['non-image responses', {status: 200, contentType: 'text/html', body: '<html/>'}],
  ])('reject upstream %s', (_name, response) => {
    const app = application(params => params.url.endsWith('/flag/images')
      ? flagList('https://upload.wikimedia.org/norway.svg') : response);
    const result = app.load('/lib/flags').flagResponse('Norway');
    expect(result.status).toBe(502);
    expect(result.headers['Cache-Control']).toBe('no-store');
  });
});

describe('chapter listings', () => {
  const uncached = {[SELECTOR]: 'external-data', [SHARED]: 'external-data'};

  it('custom selector chapter returns the five static countries', () => {
    const app = application(() => { throw new Error('unexpected request'); }, {[SELECTOR]: 'custom-selector'});
    const body = app.select().body;
    expect(body.hits.map((hit: {id: string}) => hit.id)).toEqual(countries);
    expect(body.hits[2]).toEqual({id: 'Norway', displayName: 'Norway'});
    expect(body.count).toBe(5);
    expect(body.total).toBe(5);
  });

  it('external data chapter searches, paginates, and resolves selections without caching', () => {
    const app = application(countryResponse, uncached);
    expect(app.select({query: 'AN', start: '1', count: '1'}).body).toEqual({
      hits: [{id: 'Iceland', displayName: 'Iceland'}], count: 1, total: 2,
    });
    expect(app.select({ids: 'Portugal', start: '20', query: 'Norway'}).body.hits)
      .toEqual([{id: 'Portugal', displayName: 'Portugal'}]);
    expect(app.calls).toHaveLength(2);
    expect(app.caches).toHaveLength(0);
  });

  it('external data chapter returns a controlled error when the API fails', () => {
    const app = application(() => ({status: 503, body: 'Unavailable'}), uncached);
    expect(app.select().status).toBe(502);
  });

  it('flags and GraphQL work with the uncached shared module', () => {
    const app = application(params => params.url.endsWith('/flag/images')
      ? ok([{name: 'Norway', flag: 'https://upload.wikimedia.org/norway.svg'}])
      : params.url.endsWith('/iso') ? countryResponse() : ok(['Oslo']), {[SHARED]: 'external-data'});
    expect(app.select({ids: 'Norway'}).body.hits[0].iconUrl).toBe('/admin/extension/countries?flag=Norway');
    const resolve = app.load('/guillotine/guillotine').extensions(graphQL).resolvers[PERSON_DATA].countryDetails;
    expect(resolve({source: {country: 'Norway'}})).toEqual({country: 'Norway', cities: ['Oslo']});
    expect(app.caches).toHaveLength(0);
  });
});
