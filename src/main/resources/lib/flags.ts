import type {Response} from '@enonic-types/core';
import {request} from '/lib/http-client';

export function flagUrls(): Record<string, string> {
    const flags: Record<string, string> = Object.create(null);
    try {
        const response = request({
            url: 'https://countriesnow.space/api/v0.1/countries/flag/images',
            method: 'GET', connectionTimeout: 5000, readTimeout: 10000,
        });
        if (response.status !== 200 || typeof response.body !== 'string') {
            throw new Error('Flag request failed');
        }
        const body = JSON.parse(response.body);
        if (body.error !== false || !Array.isArray(body.data)) {
            throw new Error('Invalid flag response');
        }
        body.data.forEach((item: {name?: string; flag?: string}) => {
            if (item && typeof item.name === 'string' && typeof item.flag === 'string' &&
                item.flag.indexOf('https://upload.wikimedia.org/') === 0) {
                flags[item.name] = item.flag;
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
