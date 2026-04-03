import { Router } from "express";
import { z } from "zod";
export const briefRouter = Router();
const briefSchema = z.object({
    clientName: z.string(),
    industry: z.string(),
    website: z.string(),
    competitors: z.array(z.string()),
    objective: z.enum(["awareness", "consideration", "conversion"]),
    audience: z.string(),
    budget: z.number(),
    tone: z.string(),
    imageryStyle: z.string(),
    colorDirection: z.string(),
    dosAndDonts: z.string(),
});
briefRouter.post("/generate", async (req, res) => {
    const parsed = briefSchema.safeParse(req.body);
    if (!parsed.success) {
        return res.status(400).json({ error: "Validation failed", details: parsed.error.flatten() });
    }
    const key = process.env.OPENAI_API_KEY;
    if (!key) {
        return res.status(503).json({ error: "OPENAI_API_KEY not configured on campaign-api" });
    }
    const body = parsed.data;
    const prompt = `You are a creative director. Return ONLY valid JSON with keys:
campaignTitle (string),
headlines (array of exactly 3 strings),
toneOfVoice (string),
channels (array of { name, budgetPercent } summing to 100),
heroVisualDirection (string).
Brief: ${JSON.stringify(body)}`;
    const r = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
            Authorization: `Bearer ${key}`,
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            model: process.env.OPENAI_MODEL || "gpt-4o-mini",
            messages: [
                { role: "system", content: "Respond with JSON only, no markdown." },
                { role: "user", content: prompt },
            ],
            temperature: 0.7,
        }),
    });
    if (!r.ok) {
        const err = await r.text();
        return res.status(502).json({ error: "OpenAI request failed", detail: err.slice(0, 500) });
    }
    const data = (await r.json());
    const text = data.choices?.[0]?.message?.content?.trim() ?? "";
    let parsedJson;
    try {
        parsedJson = JSON.parse(text.replace(/^```json\s*|\s*```$/g, ""));
    }
    catch {
        return res.status(502).json({ error: "Could not parse AI response", raw: text.slice(0, 800) });
    }
    res.json({ result: parsedJson });
});
