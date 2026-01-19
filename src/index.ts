import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";
import { cors } from "hono/cors";
import members from "./routes/members.js";
import chores from "./routes/chores.js";
import completions from "./routes/completions.js";

const app = new Hono();

app.use("*", cors());

app.route("/api/members", members);
app.route("/api/chores", chores);
app.route("/api/completions", completions);

app.get("/api/health", (c) => {
  return c.json({ status: "healthy", timestamp: new Date().toISOString() });
});

app.use("/*", serveStatic({ root: "./public" }));

const port = parseInt(process.env.PORT || "3000", 10);

console.log(`Server running at http://localhost:${port}`);

serve({
  fetch: app.fetch,
  port,
});
