import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import userModel from "../models/user.model.js";

passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: process.env.GOOGLE_CALLBACK_URL || "http://localhost:5000/api/auth/google/callback",
    },

    async (accessToken, refreshToken, profile, done) => {
      try {
        // Get Google email
        const email = profile.emails?.[0]?.value;

        if (!email) {
          return done(null, false);
        }

        // Check Google email verification
        const isGoogleEmailVerified =
          profile._json?.email_verified === true;

        if (!isGoogleEmailVerified) {
          return done(null, false);
        }

        // Find existing registered user
        const user = await userModel.findOne({
          email: email.toLowerCase(),
        });

        // User must register first
        if (!user) {
          return done(null, false);
        }

        // User must verify email first
        if (!user.verified) {
          return done(null, false);
        }

        // Check existing Google ID
        if (user.googleId && user.googleId !== profile.id) {
          return done(null, false);
        }

        // Link Google account to existing user
        if (!user.googleId) {
          user.googleId = profile.id;
          await user.save();
        }

        // Login successful
        return done(null, user);

      } catch (error) {
        return done(error, null);
      }
    }
  )
);

export default passport;
