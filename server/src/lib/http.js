
export class HttpError extends Error {
    constructor(message, status) {
        super(message);
        this.name = "HttpError";
        this.status = status;
    }
}

export async function fetchJson(url, { timeoutMs = 5000 } = {}) {
    const response = await fetch(url, {
        signal: AbortSignal.timeout(timeoutMs),
    });

    if (!response.ok) {
        throw new HttpError(
            `HTTP Error: ${response.status}`,
            response.status
        );
    }

    return await response.json();
}

export async function retry(
    fn,
    { times = 3, delayMs = 200, shouldRetry = () => true } = {}
) {
    let lastError;

    for (let attempt = 0; attempt < times; attempt++) {
        try {
            return await fn();
        } catch (error) {
            lastError = error;

            if (
                attempt === times - 1 ||
                !shouldRetry(error)
            ) {
                throw error;
            }

            const waitTime = delayMs * 2 ** attempt;

            await new Promise(resolve => {
                setTimeout(resolve, waitTime);
            });
        }
    }

    throw lastError;
}

export async function fetchJsonWithRetry(url, options = {}) {
    return retry(
        () => fetchJson(url, options),
        {
            times: 3,
            delayMs: 200,
            shouldRetry: error => {
                if (error instanceof HttpError) {
                    return error.status >= 500;
                }

                return true;
            },
        }
    );
}

export async function loadAll(urls) {
    const results = await Promise.allSettled(
        urls.map(url => fetchJsonWithRetry(url))
    );

    const ok = [];
    const failed = [];

    results.forEach((result, index) => {
        if (result.status === "fulfilled") {
            ok.push({
                url: urls[index],
                data: result.value,
            });
        } else {
            failed.push({
                url: urls[index],
                error: result.reason,
            });
        }
    });

    return { ok, failed };
}
