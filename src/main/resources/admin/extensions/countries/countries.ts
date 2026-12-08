import type {Request, Response} from '@enonic-types/core';
import {flagUrls, flagResponse} from '/lib/flags';
import {fetchCountryList} from '/lib/countries';

type Parameter = string | string[] | undefined;

function first(value: Parameter): string {
    return (Array.isArray(value) ? value[0] : value) || '';
}

function offset(value: Parameter, fallback: number): number {
    const text = first(value);
    return /^\d+$/.test(text) && isFinite(Number(text)) ? Number(text) : fallback;
}

export function GET(request: Request): Response {
    if (request.params.flag !== undefined) {
        return flagResponse(first(request.params.flag));
    }
    try {
        const countries = fetchCountryList();
        const value = request.params.ids;
        const ids = value ? (Array.isArray(value) ? value : [value]) : [];
        const query = first(request.params.query).toLowerCase();

        // Selected IDs must resolve even when they fall outside the first page
        // or don't match the current search. Country names remain the stored IDs.
        const matches = ids.length
            ? countries.filter(country => ids.indexOf(country) !== -1)
            : countries.filter(country => country.toLowerCase().indexOf(query) !== -1);
        const start = offset(request.params.start, 0);
        const count = Math.min(offset(request.params.count, 20), 100);
        const page = ids.length ? matches : matches.slice(start, start + count);
        const flags = flagUrls();
        const hits = page.map(country => ({
            id: country,
            displayName: country,
            iconUrl: flags[country] ? request.path + '?flag=' + encodeURIComponent(country) : undefined,
        }));

        return {
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({hits, count: hits.length, total: matches.length}),
        };
    } catch (error) {
        log.error('Country selector failed: %s', String(error));
        return {
            status: 502,
            contentType: 'application/json',
            body: JSON.stringify({error: 'Countries could not be loaded. Try again later.'}),
        };
    }
}
