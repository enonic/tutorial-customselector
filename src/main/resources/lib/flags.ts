import {request} from '/lib/http-client';

export function flagUrls(): Record<string, string> {
    const flags: Record<string, string> = {};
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
