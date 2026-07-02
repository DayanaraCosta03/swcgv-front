export type UserRole = "admin" | "seller";

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
}

export interface ResponseAuthLogin {
  token: string;
  user: User;
}
