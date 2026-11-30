const rawRuntimeApiUrl =
    typeof globalThis !== 'undefined'
        ? (globalThis as { __IMPULSA_API_URL__?: unknown }).__IMPULSA_API_URL__
        : undefined;

const runtimeApiUrl =
    typeof rawRuntimeApiUrl === 'string'
        ? rawRuntimeApiUrl.trim().replace(/\/+$/, '')
        : '';

export const environment = {
    production: true,
    apiUrl: runtimeApiUrl || '/api/v1',
};
