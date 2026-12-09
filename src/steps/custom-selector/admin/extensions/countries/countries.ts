import type {Response} from '@enonic-types/core';

export function GET(): Response {
    const countries = ['France', 'Iceland', 'Norway', 'Portugal', 'United States'];
    const hits = countries.map(country => ({id: country, displayName: country}));

    return {
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({hits, count: hits.length, total: hits.length}),
    };
}
