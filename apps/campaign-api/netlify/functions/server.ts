import type { Handler } from "@netlify/functions";
import serverless from "serverless-http";
import { createApp } from "../../src/app";
import { migrateIfNeeded } from "../../src/migrate";
import { seedIfEmpty } from "../../src/seed";

let cached: ReturnType<typeof serverless> | undefined;

export const handler: Handler = async (event, context) => {
  const ctx = context as { callbackWaitsForEmptyEventLoop?: boolean };
  ctx.callbackWaitsForEmptyEventLoop = false;
  if (!cached) {
    await migrateIfNeeded();
    await seedIfEmpty();
    cached = serverless(createApp());
  }
  return cached(event, context);
};
