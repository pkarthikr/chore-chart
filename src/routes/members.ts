import { Hono } from "hono";
import {
  getAllMembers,
  createMember,
  deleteMember,
} from "../db/dynamodb.js";
import type { CreateMemberRequest, ApiResponse, Member } from "../types/index.js";

const members = new Hono();

members.get("/", async (c) => {
  try {
    const memberList = await getAllMembers();
    const response: ApiResponse<Member[]> = {
      success: true,
      data: memberList,
    };
    return c.json(response);
  } catch (error) {
    const response: ApiResponse<null> = {
      success: false,
      error: error instanceof Error ? error.message : "Failed to fetch members",
    };
    return c.json(response, 500);
  }
});

members.post("/", async (c) => {
  try {
    const body = await c.req.json<CreateMemberRequest>();

    if (!body.name || typeof body.name !== "string" || body.name.trim() === "") {
      const response: ApiResponse<null> = {
        success: false,
        error: "Name is required and must be a non-empty string",
      };
      return c.json(response, 400);
    }

    const member = await createMember(body.name.trim());
    const response: ApiResponse<Member> = {
      success: true,
      data: member,
    };
    return c.json(response, 201);
  } catch (error) {
    const response: ApiResponse<null> = {
      success: false,
      error: error instanceof Error ? error.message : "Failed to create member",
    };
    return c.json(response, 500);
  }
});

members.delete("/:id", async (c) => {
  try {
    const id = c.req.param("id");

    if (!id) {
      const response: ApiResponse<null> = {
        success: false,
        error: "Member ID is required",
      };
      return c.json(response, 400);
    }

    await deleteMember(id);
    const response: ApiResponse<{ id: string }> = {
      success: true,
      data: { id },
    };
    return c.json(response);
  } catch (error) {
    const response: ApiResponse<null> = {
      success: false,
      error: error instanceof Error ? error.message : "Failed to delete member",
    };
    return c.json(response, 500);
  }
});

export default members;
