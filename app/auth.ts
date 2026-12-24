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

// セッションにはユーザー ID だけを保持する。
passport.serializeUser((user, done) => done(null, user.id));
passport.deserializeUser<number>((id, done) => {
  User.findById(id)
    .then((user) => done(null, user ?? false))
    .catch(done);
});

export = passport;
