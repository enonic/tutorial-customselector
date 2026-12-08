const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {runInNewContext} = require('node:vm');
const {test} = require('node:test');

function application(respond) {
    const modules = {};
    const calls = [];
    const caches = [];
    function load(path) {
        if (modules[path]) return modules[path];
        if (path === '/lib/http-client') return {request(params) {
            if (!params.url.endsWith('/flag/images')) calls.push(params);
            return respond(params);
        }};
        if (path === '/lib/cache') return {newCache({size}) {
            const values = new Map();
            caches.push(values);
            return {get(key, fetcher) {
                if (values.has(key)) return values.get(key);
                const value = fetcher();
                if (values.size >= size) values.delete(values.keys().next().value);
                values.set(key, value);
                return value;
            }};
        }};
        const exports = {};
        modules[path] = exports;
        runInNewContext(readFileSync(join(__dirname, '../build/typescript', path + '.js'), 'utf8'), {
            exports, require: load,
            app: {name: 'com.example.tutorial.customselector'},
            log: {error() {}},
        }, {filename: path});
        return exports;
    }
    return {load, calls, caches, select(params = {}) {
        const response = load('/admin/extensions/countries/countries').GET({params, path: '/admin/extension/countries'});
        return {...response, body: JSON.parse(response.body)};
    }};
}

const countries = ['France', 'Iceland', 'Norway', 'Portugal', 'United States'];
const ok = data => ({status: 200, body: JSON.stringify({error: false, data})});
const countryResponse = () => ok(countries.map(name => ({name})));

test('search is case-insensitive and pagination reports the full match count', () => {
    const app = application(countryResponse);
    assert.deepEqual(app.select({query: 'AN', start: '1', count: '1'}).body, {
        hits: [{id: 'Iceland', displayName: 'Iceland'}], count: 1, total: 2,
    });
    assert.deepEqual(app.select({start: '99'}).body, {hits: [], count: 0, total: 5});
    assert.equal(app.calls.length, 1);
});

test('saved selections resolve by ID independently of search and pagination', () => {
    const app = application(countryResponse);
    assert.deepEqual(app.select({ids: 'Portugal', start: '20', count: '0', query: 'Norway'}).body,
        {hits: [{id: 'Portugal', displayName: 'Portugal'}], count: 1, total: 1});
    assert.deepEqual(app.select({ids: ['Norway', 'missing', 'France']}).body.hits.map(hit => hit.id),
        ['France', 'Norway']);
});

test('pagination handles zero, invalid values, repeated parameters, and an upper bound', () => {
    const app = application(() => ok(Array.from({length: 150}, (_, i) => ({name: 'Country ' + i}))));
    assert.equal(app.select({count: '0'}).body.count, 0);
    assert.equal(app.select({start: '-1', count: 'bad'}).body.count, 20);
    assert.equal(app.select({count: '999999'}).body.count, 100);
    assert.equal(app.select({query: ['Country 149'], count: ['1']}).body.hits[0].id, 'Country 149');
});

test('country and city caches do not evict each other', () => {
    const app = application(params => params.url.endsWith('/iso') ? countryResponse() : ok(['Oslo']));
    const lib = app.load('/lib/countries');
    app.select();
    lib.fetchCityList('Norway');
    lib.fetchCityList('France');
    lib.fetchCityList('Norway');
    app.select();
    assert.equal(app.calls.length, 3);
    assert.equal(app.calls[1].queryParams.country, 'Norway');
});

for (const [name, response] of Object.entries({
    'HTTP failure': {status: 503, body: 'Unavailable'},
    'invalid JSON': {status: 200, body: '<html>Unavailable</html>'},
    'API error': {status: 200, body: JSON.stringify({error: true, data: []})},
    'missing data': {status: 200, body: JSON.stringify({error: false})},
    'invalid country': ok([{name: null}]),
})) {
    test(name + ' returns a controlled error and is not cached', () => {
        let fail = true;
        const app = application(() => fail ? response : countryResponse());
        assert.equal(app.select().status, 502);
        fail = false;
        assert.equal(app.select().body.total, 5);
        assert.equal(app.calls.length, 2);
    });
}

test('invalid city responses are rejected without caching', () => {
    const app = application(() => ok([42]));
    assert.throws(() => app.load('/lib/countries').fetchCityList('Norway'), /invalid city/);
    assert.equal(app.caches[1].size, 0);
});

test('GraphQL extension registers app-specific types and resolves cities only on demand', () => {
    const app = application(() => ok(['Oslo']));
    const extension = app.load('/guillotine/guillotine').extensions({
        GraphQLString: 'String', list: type => [type], reference: type => type,
    });
    const prefix = 'com_example_tutorial_customselector_';
    const personType = prefix + 'Person_Data';
    let fields;
    extension.creationCallbacks[personType]({addFields(value) { fields = value; }});
    assert.equal(fields.countryDetails.type, prefix + 'CountryDetails');
    const resolve = extension.resolvers[personType].countryDetails;
    assert.equal(resolve({source: {}}), null);
    assert.equal(app.calls.length, 0);
    const result = resolve({source: {country: 'Norway'}});
    assert.deepEqual(JSON.parse(JSON.stringify(result)), {country: 'Norway', cities: ['Oslo']});
});


test('flags use the permitted host and accompany search and saved selections', () => {
    const app = application(params => params.url.endsWith('/flag/images')
        ? ok([{name: 'Norway', flag: 'https://upload.wikimedia.org/wikipedia/commons/d/d9/Flag_of_Norway.svg'},
              {name: 'France', flag: 'https://upload.wikimedia.org.evil.example/flag.svg'}])
        : countryResponse());
    assert.equal(app.select({query: 'nor'}).body.hits[0].iconUrl, '/admin/extension/countries?flag=Norway');
    assert.equal(app.select({ids: 'Norway', start: '99'}).body.hits[0].displayName, 'Norway');
    assert.equal(app.select({ids: 'France'}).body.hits[0].iconUrl, undefined);
});

test('flag API failures leave country selection functional', () => {
    const app = application(params => params.url.endsWith('/flag/images')
        ? {status: 503, body: 'Unavailable'} : countryResponse());
    assert.equal(app.select({ids: 'Norway'}).status, 200);
    assert.equal(app.select({ids: 'Norway'}).body.hits[0].iconUrl, undefined);
});


test('flag proxy resolves country names and returns SVG without following redirects', () => {
    const app = application(params => params.url.endsWith('/flag/images')
        ? ok([{name: 'Norway', flag: 'https://upload.wikimedia.org/norway.svg'}])
        : {status: 200, contentType: 'image/svg+xml', bodyStream: '<svg/>'});
    const response = app.load('/admin/extensions/countries/countries').GET({params: {flag: 'Norway'}});
    assert.equal(response.status, 200);
    assert.equal(response.body, '<svg/>');
    assert.equal(response.contentType, 'image/svg+xml');
    assert.equal(response.headers['Cache-Control'], 'private, max-age=31536000');
    assert.equal(app.calls[0].followRedirects, false);
    assert.equal(app.load('/lib/flags').flagResponse('https://example.com').status, 404);
    assert.equal(app.load('/lib/flags').flagResponse('https://example.com').headers['Cache-Control'], 'no-store');
    assert.equal(app.calls.length, 1);
});

test('flag proxy rejects redirects and non-image upstream responses', () => {
    for (const response of [{status: 302, contentType: 'image/svg+xml', body: ''},
                            {status: 200, contentType: 'text/html', body: '<html/>'}]) {
        const app = application(params => params.url.endsWith('/flag/images')
            ? ok([{name: 'Norway', flag: 'https://upload.wikimedia.org/norway.svg'}]) : response);
        assert.equal(app.load('/lib/flags').flagResponse('Norway').status, 502);
        assert.equal(app.load('/lib/flags').flagResponse('Norway').headers['Cache-Control'], 'no-store');
    }
});
