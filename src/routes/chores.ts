import { Hono } from "hono";
import {
  getAllChores,
  createChore,
  deleteChore,
} from "../db/dynamodb.js";
import type { CreateChoreRequest, ApiResponse, Chore } from "../types/index.js";

const chores = new Hono();

chores.get("/", async (c) => {
  try {
    const choreList = await getAllChores();
    const response: ApiResponse<Chore[]> = {
      success: true,
      data: choreList,
    };
    return c.json(response);
  } catch (error) {
    const response: ApiResponse<null> = {
      success: false,
      error: error instanceof Error ? error.message : "Failed to fetch chores",
    };
    return c.json(response, 500);
  }
});

chores.post("/", async (c) => {
  try {
    const body = await c.req.json<CreateChoreRequest>();

    if (!body.name || typeof body.name !== "string" || body.name.trim() === "") {
      const response: ApiResponse<null> = {
        success: false,
        error: "Name is required and must be a non-empty string",
      };
      return c.json(response, 400);
    }

    if (!body.assignedTo || typeof body.assignedTo !== "string" || body.assignedTo.trim() === "") {
      const response: ApiResponse<null> = {
        success: false,
        error: "AssignedTo is required and must be a non-empty string",
      };
      return c.json(response, 400);
    }

    const chore = await createChore(body.name.trim(), body.assignedTo.trim());
    const response: ApiResponse<Chore> = {
      success: true,
      data: chore,
    };
    return c.json(response, 201);
  } catch (error) {
    const response: ApiResponse<null> = {
      success: false,
      error: error instanceof Error ? error.message : "Failed to create chore",
    };
    return c.json(response, 500);
  }
});

chores.delete("/:id", async (c) => {
  try {
    const id = c.req.param("id");

    if (!id) {
      const response: ApiResponse<null> = {
        success: false,
        error: "Chore ID is required",
      };
      return c.json(response, 400);
    }

    await deleteChore(id);
    const response: ApiResponse<{ id: string }> = {
      success: true,
      data: { id },
    };
    return c.json(response);
  } catch (error) {
    const response: ApiResponse<null> = {
      success: false,
      error: error instanceof Error ? error.message : "Failed to delete chore",
    };
    return c.json(response, 500);
  }
});

export default chores;
