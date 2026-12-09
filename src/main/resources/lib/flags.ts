import type {Response} from '@enonic-types/core';
import {request} from '/lib/http-client';
import {fetchData} from '/lib/countries';

export function flagUrls(): Record<string, string> {
    const flags: Record<string, string> = Object.create(null);
    try {
        fetchData('/flag/images').forEach(item => {
            const {name, flag} = (item || {}) as {name?: unknown; flag?: unknown};
            if (typeof name === 'string' && typeof flag === 'string' &&
                flag.indexOf('https://upload.wikimedia.org/') === 0) {
                flags[name] = flag;
            }
        });
    } catch (error) {
        log.error('Country flags unavailable: %s', String(error));
    }
    return flags;
}

export function flagResponse(country: string): Response {
    const url = flagUrls()[country];
    if (!url) {
        return {status: 404, contentType: 'text/plain', body: 'Flag not found', headers: {'Cache-Control': 'no-store'}};
    }
    try {
        const response = request({
            url, method: 'GET', followRedirects: false,
            headers: {
                'User-Agent': 'EnonicCustomSelectorTutorial/1.0 (https://github.com/enonic/tutorial-customselector)',
            },
            connectionTimeout: 5000, readTimeout: 10000,
        });
        if (response.status !== 200 || !response.contentType || response.contentType.split(';')[0] !== 'image/svg+xml') {
            throw new Error('Flag image unavailable: HTTP ' + response.status + ', ' + response.contentType);
        }
        return {
            status: 200,
            contentType: 'image/svg+xml',
            body: response.bodyStream,
            headers: {
                'Cache-Control': 'private, max-age=31536000',
                'X-Content-Type-Options': 'nosniff',
                'Content-Disposition': 'attachment; filename="flag.svg"',
            },
        };
    } catch (error) {
        log.error('Country flag unavailable: %s', String(error));
        return {status: 502, contentType: 'text/plain', body: 'Flag unavailable', headers: {'Cache-Control': 'no-store'}};
    }
}
