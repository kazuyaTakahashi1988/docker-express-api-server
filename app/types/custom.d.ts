import "express-session";

import type { Dialect } from "sequelize";

declare global {
  namespace NodeJS {
    interface ProcessEnv {
      DB_DIALECT?: Dialect;
    }
  }

  namespace Express {
    interface Locals {
      cspNonce: string;
    }

    interface User {
      id: number | string;
      name?: unknown;
      email?: unknown;
      password?: string;
      image?: unknown;
      rememberToken?: string;
      save?: () => Promise<unknown>;
    }
  }
}

declare module "express-session" {
  interface SessionData {
    passport?: { user?: Express.User };
  }
}

declare module "passport" {
  interface AuthenticateOptions {
    badRequestMessage?: string;
  }
}
