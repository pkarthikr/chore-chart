import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  ScanCommand,
  PutCommand,
  DeleteCommand,
  GetCommand,
} from "@aws-sdk/lib-dynamodb";
import { v4 as uuidv4 } from "uuid";
import type { Member, Chore, ChoreCompletion } from "../types/index.js";

const TABLE_NAME = process.env.DYNAMODB_TABLE || "ChoreChartMembers";
const CHORES_TABLE_NAME = process.env.DYNAMODB_CHORES_TABLE || "ChoreChartChores";
const COMPLETIONS_TABLE_NAME = process.env.DYNAMODB_COMPLETIONS_TABLE || "ChoreChartCompletions";
const USE_MEMORY_STORE = process.env.USE_MEMORY_STORE === "true";

// In-memory store for local development
const memoryStore: Map<string, Member> = new Map();
const choresMemoryStore: Map<string, Chore> = new Map();
const completionsMemoryStore: Map<string, ChoreCompletion> = new Map();

const client = new DynamoDBClient({
  region: process.env.AWS_REGION || "us-east-1",
  ...(process.env.DYNAMODB_ENDPOINT && {
    endpoint: process.env.DYNAMODB_ENDPOINT,
  }),
});

const docClient = DynamoDBDocumentClient.from(client);

export async function getAllMembers(): Promise<Member[]> {
  if (USE_MEMORY_STORE) {
    return Array.from(memoryStore.values());
  }

  const command = new ScanCommand({
    TableName: TABLE_NAME,
  });

  const response = await docClient.send(command);
  return (response.Items || []) as Member[];
}

export async function getMemberById(id: string): Promise<Member | null> {
  if (USE_MEMORY_STORE) {
    return memoryStore.get(id) || null;
  }

  const command = new GetCommand({
    TableName: TABLE_NAME,
    Key: { id },
  });

  const response = await docClient.send(command);
  return (response.Item as Member) || null;
}

export async function createMember(name: string): Promise<Member> {
  const member: Member = {
    id: uuidv4(),
    name,
    createdAt: new Date().toISOString(),
  };

  if (USE_MEMORY_STORE) {
    memoryStore.set(member.id, member);
    return member;
  }

  const command = new PutCommand({
    TableName: TABLE_NAME,
    Item: member,
  });

  await docClient.send(command);
  return member;
}

export async function deleteMember(id: string): Promise<boolean> {
  if (USE_MEMORY_STORE) {
    memoryStore.delete(id);
    return true;
  }

  const command = new DeleteCommand({
    TableName: TABLE_NAME,
    Key: { id },
  });

  await docClient.send(command);
  return true;
}

// Chore operations
export async function getAllChores(): Promise<Chore[]> {
  if (USE_MEMORY_STORE) {
    return Array.from(choresMemoryStore.values());
  }

  const command = new ScanCommand({
    TableName: CHORES_TABLE_NAME,
  });

  const response = await docClient.send(command);
  return (response.Items || []) as Chore[];
}

export async function createChore(name: string, assignedTo: string): Promise<Chore> {
  const chore: Chore = {
    id: uuidv4(),
    name,
    assignedTo,
    createdAt: new Date().toISOString(),
  };

  if (USE_MEMORY_STORE) {
    choresMemoryStore.set(chore.id, chore);
    return chore;
  }

  const command = new PutCommand({
    TableName: CHORES_TABLE_NAME,
    Item: chore,
  });

  await docClient.send(command);
  return chore;
}

export async function deleteChore(id: string): Promise<boolean> {
  if (USE_MEMORY_STORE) {
    choresMemoryStore.delete(id);
    return true;
  }

  const command = new DeleteCommand({
    TableName: CHORES_TABLE_NAME,
    Key: { id },
  });

  await docClient.send(command);
  return true;
}

// Completion operations
export async function getCompletions(startDate: string, endDate: string): Promise<ChoreCompletion[]> {
  if (USE_MEMORY_STORE) {
    return Array.from(completionsMemoryStore.values()).filter(
      (c) => c.date >= startDate && c.date <= endDate
    );
  }

  const command = new ScanCommand({
    TableName: COMPLETIONS_TABLE_NAME,
    FilterExpression: "#date BETWEEN :start AND :end",
    ExpressionAttributeNames: {
      "#date": "date",
    },
    ExpressionAttributeValues: {
      ":start": startDate,
      ":end": endDate,
    },
  });

  const response = await docClient.send(command);
  return (response.Items || []) as ChoreCompletion[];
}

export async function createCompletion(choreId: string, date: string): Promise<ChoreCompletion> {
  // Check if completion already exists for this chore and date
  if (USE_MEMORY_STORE) {
    const existing = Array.from(completionsMemoryStore.values()).find(
      (c) => c.choreId === choreId && c.date === date
    );
    if (existing) {
      return existing;
    }
  }

  const completion: ChoreCompletion = {
    id: uuidv4(),
    choreId,
    date,
    completedAt: new Date().toISOString(),
  };

  if (USE_MEMORY_STORE) {
    completionsMemoryStore.set(completion.id, completion);
    return completion;
  }

  const command = new PutCommand({
    TableName: COMPLETIONS_TABLE_NAME,
    Item: completion,
  });

  await docClient.send(command);
  return completion;
}

export async function deleteCompletion(choreId: string, date: string): Promise<boolean> {
  if (USE_MEMORY_STORE) {
    const existing = Array.from(completionsMemoryStore.entries()).find(
      ([, c]) => c.choreId === choreId && c.date === date
    );
    if (existing) {
      completionsMemoryStore.delete(existing[0]);
    }
    return true;
  }

  // For DynamoDB, we need to find the completion first, then delete it
  const scanCommand = new ScanCommand({
    TableName: COMPLETIONS_TABLE_NAME,
    FilterExpression: "choreId = :choreId AND #date = :date",
    ExpressionAttributeNames: {
      "#date": "date",
    },
    ExpressionAttributeValues: {
      ":choreId": choreId,
      ":date": date,
    },
  });

  const response = await docClient.send(scanCommand);
  const items = response.Items || [];

  for (const item of items) {
    const deleteCommand = new DeleteCommand({
      TableName: COMPLETIONS_TABLE_NAME,
      Key: { id: item.id },
    });
    await docClient.send(deleteCommand);
  }

  return true;
}
