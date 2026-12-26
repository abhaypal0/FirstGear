import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import userModel from "../models/user.model.js";
import { config } from "../config/config.js";

passport.use(
  new GoogleStrategy(
    {
      clientID: config.GOOGLE_CLIENT_ID,
      clientSecret: config.GOOGLE_CLIENT_SECRET,
      callbackURL: config.GOOGLE_CALLBACK_URL,
      // State validation is handled explicitly via Redis single-use state tokens
      // in auth.routes.js so the flow stays stateless without express-session.
      state: false,
    },

    async (accessToken, refreshToken, profile, done) => {
      try {
        const googleId = profile?.id;
        const email = profile?.emails?.[0]?.value?.trim().toLowerCase();

        if (!googleId || !email) {
          return done(null, false, { reason: "google_profile_incomplete" });
        }

        const isGoogleEmailVerified =
          profile._json?.email_verified === true;

        if (!isGoogleEmailVerified) {
          return done(null, false, { reason: "google_email_unverified" });
        }

        // First check if this Google ID is already linked to a user.
        let user = await userModel
          .findOne({ googleId })
          .select("+tokenVersion");

        if (user) {
          if (!user.verified) {
            return done(null, false, { reason: "email_unverified" });
          }

          if (user.status !== "active") {
            return done(null, false, { reason: "account_inactive" });
          }

          return done(null, user);
        }

        // Otherwise require an existing registered, verified, active account.
        user = await userModel
          .findOne({ email })
          .select("+tokenVersion");

        if (!user) {
          return done(null, false, { reason: "account_not_registered" });
        }

        if (!user.verified) {
          return done(null, false, { reason: "email_unverified" });
        }

        if (user.status !== "active") {
          return done(null, false, { reason: "account_inactive" });
        }

        if (user.googleId && user.googleId !== googleId) {
          return done(null, false, { reason: "google_account_mismatch" });
        }

        // Atomically link googleId only if not already linked to another ID.
        if (!user.googleId) {
          const linked = await userModel
            .findOneAndUpdate(
              {
                _id: user._id,
                $or: [{ googleId: { $exists: false } }, { googleId: null }, { googleId }],
                verified: true,
                status: "active",
              },
              { $set: { googleId } },
              { new: true },
            )
            .select("+tokenVersion");

          if (!linked) {
            return done(null, false, { reason: "google_link_conflict" });
          }

          return done(null, linked);
        }

        return done(null, user);
      } catch (error) {
        if (error?.code === 11000) {
          return done(null, false, { reason: "google_already_linked" });
        }

        return done(error, null);
      }
    },
  ),
);

export default passport;
