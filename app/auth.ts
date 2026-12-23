import bcrypt from "bcryptjs";
import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";

import * as User from "./models/user";

passport.use(
  new LocalStrategy({ usernameField: "email" }, (email, password, done) => {
    User.findByEmail(email)
      .then((user) => {
        if (user?.password && bcrypt.compareSync(password, user.password)) {
          return done(null, user); // ログイン成功
        }
        return done(null, false, {
          message: "認証情報と一致するレコードがありません。",
        });
      })
      .catch(done);
  }),
);

// Session
passport.serializeUser((user, done) => {
  done(null, user);
});
passport.deserializeUser<Express.User>((user, done) => {
  done(null, user);
});

export = passport;
