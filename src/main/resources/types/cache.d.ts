// lib-cache ships its runtime separately from TypeScript declarations.
export interface Cache<T> {
    get(key: string, fetcher: () => T): T;
}

export declare function newCache<T>(params: {size: number; expire: number}): Cache<T>;
