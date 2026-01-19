import { Hono } from "hono";
import { handle } from "hono/aws-lambda";
import members from "./routes/members.js";
import chores from "./routes/chores.js";
import completions from "./routes/completions.js";

const app = new Hono();

app.route("/api/members", members);
app.route("/api/chores", chores);
app.route("/api/completions", completions);

app.get("/api/health", (c) => {
  return c.json({ status: "healthy", timestamp: new Date().toISOString() });
});

export const handler = handle(app);
