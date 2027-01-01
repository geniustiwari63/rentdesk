
import {
    describe,
    it,
    expect,
    beforeAll,
    afterAll
} from "vitest";

import { createServer } from "node:http";

import {
    fetchJson,
    HttpError,
    retry,
    fetchJsonWithRetry,
    loadAll
} from "../src/lib/http.js";

let server;
let baseUrl;
let recoveryAttempts = 0;

beforeAll(async () => {
    server = createServer((req, res) => {
        if (req.url === "/success") {
            res.writeHead(200, {
                "Content-Type": "application/json",
            });
            res.end(JSON.stringify({ message: "Success" }));

        } else if (req.url === "/404") {
            res.writeHead(404);
            res.end("Not Found");

        } else if (req.url === "/500") {
            res.writeHead(500);
            res.end("Server Error");

        } else if (req.url === "/slow") {
            setTimeout(() => {
                res.writeHead(200, {
                    "Content-Type": "application/json",
                });
                res.end(JSON.stringify({ message: "Slow response" }));
            }, 1000);

        } else if (req.url === "/recover") {
            recoveryAttempts++;

            if (recoveryAttempts === 1) {
                res.writeHead(500);
                res.end("Temporary Server Error");
            } else {
                res.writeHead(200, {
                    "Content-Type": "application/json",
                });
                res.end(JSON.stringify({ message: "Recovered" }));
            }
        }
    });

    await new Promise(resolve => {
        server.listen(0, "127.0.0.1", resolve);
    });

    baseUrl = `http://127.0.0.1:${server.address().port}`;
});

afterAll(async () => {
    await new Promise(resolve => server.close(resolve));
});

describe("fetchJson", () => {
    it("returns JSON when the request succeeds", async () => {
        const result = await fetchJson(`${baseUrl}/success`);

        expect(result).toEqual({ message: "Success" });
    });

    it("throws HttpError for 404", async () => {
        await expect(
            fetchJson(`${baseUrl}/404`)
        ).rejects.toMatchObject({
            name: "HttpError",
            status: 404,
        });
    });

    it("throws HttpError for 500", async () => {
        await expect(
            fetchJson(`${baseUrl}/500`)
        ).rejects.toMatchObject({
            name: "HttpError",
            status: 500,
        });
    });

    it("stops when the request exceeds the timeout", async () => {
        await expect(
            fetchJson(`${baseUrl}/slow`, {
                timeoutMs: 100,
            })
        ).rejects.toThrow();
    });
});

describe("retry", () => {
    it("retries after failures and eventually succeeds", async () => {
        let attempts = 0;

        const result = await retry(
            async () => {
                attempts++;

                if (attempts < 3) {
                    throw new Error("Temporary failure");
                }

                return "Success";
            },
            { delayMs: 10 }
        );

        expect(result).toBe("Success");
        expect(attempts).toBe(3);
    });

    it("throws the last error after all attempts fail", async () => {
        let attempts = 0;

        await expect(
            retry(
                async () => {
                    attempts++;
                    throw new Error(`Failure ${attempts}`);
                },
                { delayMs: 10 }
            )
        ).rejects.toThrow("Failure 3");

        expect(attempts).toBe(3);
    });

    it("does not retry 4xx errors", async () => {
        let attempts = 0;

        await expect(
            retry(
                async () => {
                    attempts++;
                    throw new HttpError("Not Found", 404);
                },
                {
                    delayMs: 10,
                    shouldRetry: error => error.status >= 500,
                }
            )
        ).rejects.toThrow("Not Found");

        expect(attempts).toBe(1);
    });

    it("retries a 500 response and succeeds when the server recovers", async () => {
        recoveryAttempts = 0;

        const result = await fetchJsonWithRetry(
            `${baseUrl}/recover`
        );

        expect(result).toEqual({ message: "Recovered" });
        expect(recoveryAttempts).toBe(2);
    });
});


describe("loadAll", () => {
    it("keeps successful and failed results", async () => {
        const urls = [
            `${baseUrl}/success`,
            `${baseUrl}/404`,
            `${baseUrl}/success`,
        ];

        const result = await loadAll(urls);

        expect(result.ok).toHaveLength(2);
        expect(result.failed).toHaveLength(1);

        expect(result.ok[0].data).toEqual({
            message: "Success",
        });

        expect(result.failed[0].url).toBe(`${baseUrl}/404`);
        expect(result.failed[0].error.status).toBe(404);
    });

    it("returns empty arrays when given no URLs", async () => {
        const result = await loadAll([]);

        expect(result).toEqual({
            ok: [],
            failed: [],
        });
    });
});

