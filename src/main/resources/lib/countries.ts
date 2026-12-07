import {request} from '/lib/http-client';
import {newCache} from '/lib/cache';

const API_URL = 'https://countriesnow.space/api/v0.1/countries';
const countriesCache = newCache<string[]>({size: 1, expire: 3600});
const citiesCache = newCache<string[]>({size: 250, expire: 3600});

// Validate external responses before putting them in the cache.
function fetchData(path: string, queryParams?: Record<string, string>): unknown[] {
    const response = request({
        url: API_URL + path,
        method: 'GET',
        headers: {Accept: 'application/json'},
        queryParams,
        connectionTimeout: 5000,
        readTimeout: 10000,
    });

    if (response.status !== 200 || typeof response.body !== 'string') {
        throw new Error('CountriesNow returned HTTP ' + response.status);
    }

    const body: unknown = JSON.parse(response.body);
    if (!body || typeof body !== 'object' || !('data' in body) ||
        !('error' in body) || body.error !== false || !Array.isArray(body.data)) {
        throw new Error('CountriesNow returned an invalid response');
    }
    return body.data;
}

export function fetchCountryList(): string[] {
    return countriesCache.get('countries', () => fetchData('/iso').map(country => {
        if (!country || typeof country !== 'object' || !('name' in country) ||
            typeof country.name !== 'string' || !country.name) {
            throw new Error('CountriesNow returned an invalid country');
        }
        return country.name;
    }));
}

export function fetchCityList(country: string): string[] {
    return citiesCache.get(country, () => fetchData('/cities/q', {country}).map(city => {
        if (typeof city !== 'string') {
            throw new Error('CountriesNow returned an invalid city');
        }
        return city;
    }));
}
