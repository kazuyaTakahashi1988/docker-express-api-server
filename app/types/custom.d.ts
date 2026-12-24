import "passport";

declare global {
  namespace Express {
    interface User {
      id: number;
      name: string | null;
      email: string | null;
      password: string | null;
      image: string | null;
    }
  }
}
