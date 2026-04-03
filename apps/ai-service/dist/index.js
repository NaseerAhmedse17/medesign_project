import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../../../.env") });
dotenv.config({ path: path.resolve(__dirname, "../../.env") });
import { randomUUID } from "crypto";
import cors from "cors";
import express from "express";
import OpenAI from "openai";
const PORT = Number(process.env.AI_SERVICE_PORT) || 3002;
const MODEL = process.env.OPENAI_MODEL || "gpt-4o-mini";
const app = express();
app.use(cors({
    origin: true,
}));
app.use(express.json({ limit: "1mb" }));
app.use((req, res, next) => {
    const id = req.headers["x-request-id"] || randomUUID();
    req.requestId = id;
    res.setHeader("x-request-id", id);
    const start = Date.now();
    res.on("finish", () => {
        console.log(JSON.stringify({
            ts: new Date().toISOString(),
            requestId: id,
            method: req.method,
            path: req.path,
            status: res.statusCode,
            ms: Date.now() - start,
        }));
    });
    next();
});
const openai = process.env.OPENAI_API_KEY
    ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
    : null;
app.get("/health", (_req, res) => {
    res.json({
        status: openai ? "ok" : "degraded",
        model: MODEL,
        hasApiKey: Boolean(process.env.OPENAI_API_KEY),
    });
});
app.post("/generate/copy", async (req, res) => {
    const { product, tone, platform, word_limit } = req.body;
    if (!product || !tone || !platform) {
        return res.status(400).json({ error: "product, tone, platform required" });
    }
    if (!openai) {
        return res.status(503).json({ error: "OPENAI_API_KEY not configured" });
    }
    const wl = Math.min(500, Math.max(20, word_limit ?? 120));
    const prompt = `Write advertising copy for ${product} on ${platform} with tone: ${tone}. Max ~${wl} words total across headline, body, CTA. Return JSON with keys headline, body, cta only.`;
    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();
    const stream = await openai.chat.completions.create({
        model: MODEL,
        messages: [
            { role: "system", content: "Output valid JSON only." },
            { role: "user", content: prompt },
        ],
        stream: true,
        temperature: 0.8,
    });
    let buffer = "";
    for await (const chunk of stream) {
        const delta = chunk.choices[0]?.delta?.content ?? "";
        buffer += delta;
        res.write(`data: ${JSON.stringify({ chunk: delta })}\n\n`);
    }
    try {
        const parsed = JSON.parse(buffer.replace(/^```json\s*|\s*```$/g, "").trim());
        res.write(`data: ${JSON.stringify({ done: true, result: parsed })}\n\n`);
    }
    catch {
        res.write(`data: ${JSON.stringify({ done: true, raw: buffer })}\n\n`);
    }
    res.end();
});
app.post("/generate/social", async (req, res) => {
    const { platform, campaign_goal, brand_voice } = req.body;
    if (!platform || !campaign_goal || !brand_voice) {
        return res.status(400).json({ error: "platform, campaign_goal, brand_voice required" });
    }
    if (!openai)
        return res.status(503).json({ error: "OPENAI_API_KEY not configured" });
    const completion = await openai.chat.completions.create({
        model: MODEL,
        messages: [
            {
                role: "user",
                content: `Give 5 distinct social captions for ${platform}. Goal: ${campaign_goal}. Brand voice: ${brand_voice}. Return JSON array of 5 strings under key captions.`,
            },
        ],
        temperature: 0.9,
    });
    const text = completion.choices[0]?.message?.content?.trim() ?? "[]";
    let captions = [];
    try {
        const j = JSON.parse(text.replace(/^```json\s*|\s*```$/g, ""));
        captions = Array.isArray(j.captions) ? j.captions : j;
    }
    catch {
        captions = text.split("\n").filter(Boolean).slice(0, 5);
    }
    res.json({ captions: captions.slice(0, 5) });
});
app.post("/generate/hashtags", async (req, res) => {
    const { content, industry } = req.body;
    if (!content || !industry) {
        return res.status(400).json({ error: "content and industry required" });
    }
    if (!openai)
        return res.status(503).json({ error: "OPENAI_API_KEY not configured" });
    const completion = await openai.chat.completions.create({
        model: MODEL,
        messages: [
            {
                role: "user",
                content: `Suggest exactly 10 relevant hashtags for this ${industry} content (no # in JSON values): ${content}. Return JSON { "hashtags": ["tag1",...] }`,
            },
        ],
        temperature: 0.5,
    });
    const text = completion.choices[0]?.message?.content?.trim() ?? "{}";
    let hashtags = [];
    try {
        const j = JSON.parse(text.replace(/^```json\s*|\s*```$/g, ""));
        hashtags = j.hashtags || [];
    }
    catch {
        hashtags = [];
    }
    res.json({ hashtags: hashtags.slice(0, 10) });
});
const httpServer = app.listen(PORT);
httpServer.on("error", (err) => {
    if (err.code === "EADDRINUSE") {
        console.error(`
[ai-service] Port ${PORT} is already in use (another ai-service or process is bound to it).

  Fix one of:
    • Stop the other process:  lsof -i :${PORT}   then   kill <PID>
    • Or use a different port:  AI_SERVICE_PORT=3003 npm run dev:ai-service
`);
        process.exit(1);
    }
    throw err;
});
httpServer.on("listening", () => {
    console.log(`ai-service listening on http://localhost:${PORT}`);
});
