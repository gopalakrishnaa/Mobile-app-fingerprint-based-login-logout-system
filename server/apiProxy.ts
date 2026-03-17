/**
 * Vite server plugin that proxies /api/report requests to the Gemini API.
 * The API key is read from the server-side environment and never sent to the browser.
 */
import type { Plugin } from 'vite';

export function geminiProxyPlugin(): Plugin {
    return {
        name: 'gemini-proxy',
        configureServer(server) {
            server.middlewares.use('/api/report', async (req, res) => {
                if (req.method !== 'POST') {
                    res.writeHead(405, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ error: 'Method not allowed' }));
                    return;
                }

                // Read the request body (max 64 KB to prevent large payload abuse)
                const MAX_BODY_BYTES = 64 * 1024;
                let body = '';
                let bodyBytes = 0;
                for await (const chunk of req) {
                    bodyBytes += Buffer.byteLength(chunk);
                    if (bodyBytes > MAX_BODY_BYTES) {
                        res.writeHead(413, { 'Content-Type': 'application/json' });
                        res.end(JSON.stringify({ error: 'Request body too large' }));
                        return;
                    }
                    body += chunk.toString();
                }

                let parsed: { prompt: string };
                try {
                    parsed = JSON.parse(body);
                } catch {
                    res.writeHead(400, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ error: 'Invalid JSON body' }));
                    return;
                }

                if (typeof parsed.prompt !== 'string' || parsed.prompt.trim().length === 0) {
                    res.writeHead(400, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ error: 'prompt must be a non-empty string' }));
                    return;
                }

                // Read the API key from the server-side environment
                const apiKey = process.env.GEMINI_API_KEY;
                if (!apiKey) {
                    res.writeHead(500, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ error: 'GEMINI_API_KEY is not set in the server environment.' }));
                    return;
                }

                try {
                    // Dynamic import to avoid bundling the SDK into the client
                    const { GoogleGenAI } = await import('@google/genai');
                    const ai = new GoogleGenAI({ apiKey });

                    const response = await ai.models.generateContent({
                        model: 'gemini-2.5-flash',
                        contents: parsed.prompt,
                    });

                    res.writeHead(200, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ text: response.text || 'Could not generate report.' }));
                } catch (err: any) {
                    console.error('Gemini proxy error:', err);
                    res.writeHead(500, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ error: 'Error generating AI report. Check server logs.' }));
                }
            });
        },
    };
}
