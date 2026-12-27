const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export class ApiError extends Error {
    constructor(status, data = {}) {
        super(data.message || `Request failed (${status})`);
        this.name = 'ApiError';
        this.status = status;
        this.error = data.error || data.code || null;
        this.fields = data.fields || null;
        this.data = data;
    }
}

function parseBody(text) {
    if (!text) return null;
    try {
        return JSON.parse(text);
    } catch {
        return { message: text };
    }
}

export async function apiRequest(url, options = {}) {
    const method = (options.method || 'GET').toUpperCase();
    const headers = {
        Accept: 'application/json',
        ...(options.headers || {}),
    };

    if (MUTATING_METHODS.has(method)) {
        headers['X-Postafly-Client'] = 'web';
    }

    const request = {
        method,
        credentials: 'include',
        headers,
    };

    if (options.formData) {
        request.body = options.formData;
    } else if (options.body !== undefined) {
        headers['Content-Type'] = 'application/json';
        request.body = JSON.stringify(options.body);
    }

    const response = await fetch(url, request);
    const data = parseBody(await response.text());

    if (!response.ok) {
        throw new ApiError(response.status, data || {});
    }

    return data;
}

export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
    if (!error) return fallback;
    if (error.fields && typeof error.fields === 'object') {
        const fieldMessages = Object.values(error.fields).filter(Boolean);
        if (fieldMessages.length) return fieldMessages.join(' ');
    }
    return error.message || fallback;
}
