import { randomUUID } from "crypto";
export function requestIdMiddleware(req, res, next) {
    const id = req.headers["x-request-id"] || randomUUID();
    req.requestId = id;
    res.setHeader("x-request-id", id);
    next();
}
export function logWithId(req, message, meta) {
    console.log(JSON.stringify({
        ts: new Date().toISOString(),
        requestId: req.requestId,
        message,
        ...meta,
    }));
}
