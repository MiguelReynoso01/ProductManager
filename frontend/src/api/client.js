const API_BASE_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');

export class ApiError extends Error {
    constructor(message, status) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
    }
}

export async function apiRequest(path, options = {}) {
    const { token, headers: requestHeaders, ...fetchOptions } = options;
    const headers = new Headers(requestHeaders);

    if (fetchOptions.body && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
    }
    if (token) {
        headers.set('Authorization', `Bearer ${token}`);
    }

    const response = await fetch(`${API_BASE_URL}${path}`, {
        ...fetchOptions,
        headers
    });
    const data = response.status === 204 ? null : await response.json();

    if (!response.ok) {
        throw new ApiError(
            data?.message || 'No se pudo completar la solicitud.',
            response.status
        );
    }

    return data;
}
