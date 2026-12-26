import AuthScreen from "../components/AuthScreen.jsx";

import LiveAuthScreen from "../components/LiveAuthScreen.jsx";

import {
  USE_LIVE_AUTH,
} from "../services/api.js";

export default function Register() {
  if (USE_LIVE_AUTH) {
    return (
      <LiveAuthScreen
        mode="register"
      />
    );
  }

  return (
    <AuthScreen
      mode="register"
    />
  );
}