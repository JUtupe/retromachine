import { Role } from "generated/prisma/client";

export type JWTUser = {
  auth?: import("../session/access-token.service").AccessClaims;
  id: string;
  nick: string;
  email: string;
  email_verified: boolean;
  google_id: string;
  organization_id: string | null;
  organization_role: Role | null;
  teams: {
    id: string;
    role: Role;
  }[];
};

export type Token = {
  user: JWTUser;
};
