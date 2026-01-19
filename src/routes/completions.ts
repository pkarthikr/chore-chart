import { Hono } from "hono";
import {
  getCompletions,
  createCompletion,
  deleteCompletion,
} from "../db/dynamodb.js";
import type { CreateCompletionRequest, ApiResponse, ChoreCompletion } from "../types/index.js";

const completions = new Hono();

// GET /api/completions?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD
completions.get("/", async (c) => {
  try {
    const startDate = c.req.query("startDate");
    const endDate = c.req.query("endDate");

    if (!startDate || !endDate) {
      const response: ApiResponse<null> = {
        success: false,
        error: "startDate and endDate query parameters are required",
      };
      return c.json(response, 400);
    }

    const completionList = await getCompletions(startDate, endDate);
    const response: ApiResponse<ChoreCompletion[]> = {
      success: true,
      data: completionList,
    };
    return c.json(response);
  } catch (error) {
    const response: ApiResponse<null> = {
      success: false,
      error: error instanceof Error ? error.message : "Failed to fetch completions",
    };
    return c.json(response, 500);
  }
});

// POST /api/completions - Mark a chore as complete for a date
completions.post("/", async (c) => {
  try {
    const body = await c.req.json<CreateCompletionRequest>();

    if (!body.choreId || typeof body.choreId !== "string" || body.choreId.trim() === "") {
      const response: ApiResponse<null> = {
        success: false,
        error: "choreId is required",
      };
      return c.json(response, 400);
    }

    if (!body.date || typeof body.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(body.date)) {
      const response: ApiResponse<null> = {
        success: false,
        error: "date is required in YYYY-MM-DD format",
      };
      return c.json(response, 400);
    }

    // Validate date is not in the future
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const requestDate = new Date(body.date + "T00:00:00");

    if (requestDate > today) {
      const response: ApiResponse<null> = {
        success: false,
        error: "Cannot mark chores complete for future dates",
      };
      return c.json(response, 400);
    }

    const completion = await createCompletion(body.choreId.trim(), body.date);
    const response: ApiResponse<ChoreCompletion> = {
      success: true,
      data: completion,
    };
    return c.json(response, 201);
  } catch (error) {
    const response: ApiResponse<null> = {
      success: false,
      error: error instanceof Error ? error.message : "Failed to create completion",
    };
    return c.json(response, 500);
  }
});

// DELETE /api/completions/:choreId/:date - Remove completion for a chore on a date
completions.delete("/:choreId/:date", async (c) => {
  try {
    const choreId = c.req.param("choreId");
    const date = c.req.param("date");

    if (!choreId || !date) {
      const response: ApiResponse<null> = {
        success: false,
        error: "choreId and date are required",
      };
      return c.json(response, 400);
    }

    await deleteCompletion(choreId, date);
    const response: ApiResponse<{ choreId: string; date: string }> = {
      success: true,
      data: { choreId, date },
    };
    return c.json(response);
  } catch (error) {
    const response: ApiResponse<null> = {
      success: false,
      error: error instanceof Error ? error.message : "Failed to delete completion",
    };
    return c.json(response, 500);
  }
});

export default completions;
