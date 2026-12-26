import AuthScreen from "../components/AuthScreen.jsx";

import LiveAuthScreen from "../components/LiveAuthScreen.jsx";

import {
  USE_LIVE_AUTH,
} from "../services/api.js";

export default function Login() {
  if (USE_LIVE_AUTH) {
    return (
      <LiveAuthScreen
        mode="login"
      />
    );
  }

  return (
    <AuthScreen
      mode="login"
    />
  );
}