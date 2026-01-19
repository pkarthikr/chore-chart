export interface Member {
  id: string;
  name: string;
  createdAt: string;
}

export interface CreateMemberRequest {
  name: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface Chore {
  id: string;
  name: string;
  assignedTo: string;
  createdAt: string;
}

export interface CreateChoreRequest {
  name: string;
  assignedTo: string;
}

export interface ChoreCompletion {
  id: string;
  choreId: string;
  date: string; // YYYY-MM-DD format
  completedAt: string;
}

export interface CreateCompletionRequest {
  choreId: string;
  date: string;
}
