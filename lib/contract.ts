import { z } from "zod";
const text = z
  .string()
  .trim()
  .min(2)
  .max(36)
  .regex(/^[\p{L}\p{N} ._-]+$/u);
const login = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9._-]{4,32}$/);
const password = z.string().min(12).max(128);
const version = z.number().int().nonnegative();
const amount = z.number().int().min(1).max(10000000000);
export const schema = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("status") }),
  z.strictObject({ action: z.literal("demo"), viewer: z.boolean() }),
  z.strictObject({
    action: z.literal("register"),
    name: text,
    login,
    password,
  }),
  z.strictObject({ action: z.literal("login"), login, password }),
  z.strictObject({ action: z.literal("logout") }),
  z.strictObject({ action: z.literal("revoke") }),
  z.strictObject({
    action: z.literal("timeout"),
    version,
    minutes: z.union([z.literal(5), z.literal(15), z.literal(30)]),
  }),
  z.strictObject({ action: z.literal("issue"), label: text, version }),
  z.strictObject({
    action: z.literal("card"),
    id: z.string().regex(/^\d{4}$/),
    frozen: z.boolean(),
    online: z.boolean(),
    limit: amount,
    version,
  }),
  z.strictObject({
    action: z.literal("goal"),
    title: text,
    target: amount,
    version,
  }),
  z.strictObject({
    action: z.literal("deposit"),
    index: z.number().int().min(0).max(19),
    amount,
    version,
  }),
]);
export type RequestData = z.infer<typeof schema>;
