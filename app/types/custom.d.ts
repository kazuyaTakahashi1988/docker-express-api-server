import "express-session";

declare global {
  namespace Express {
    interface Locals {
      cspNonce: string;
    }

    interface User {
      id: number;
      name: string | null;
      email: string | null;
      password: string | null;
      image: string | null;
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
