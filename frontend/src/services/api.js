const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  "/api"
).replace(/\/+$/, "");

// =====================================
// API ERROR
// =====================================

export class ApiError extends Error {
  constructor(
    message,
    status = 0,
    details = null
  ) {
    super(message);

    this.name = "ApiError";

    this.status = status;

    this.details = details;
  }
}

// =====================================
// HTTP CLIENT
// =====================================

export async function apiRequest(
  endpoint,
  {
    method = "GET",
    body,
    headers = {},
    signal,
  } = {}
) {
  const path =
    endpoint.startsWith("/")
      ? endpoint
      : `/${endpoint}`;

  const requestHeaders = {
    Accept: "application/json",
    ...headers,
  };

  const options = {
    method,

    credentials: "include",

    headers: requestHeaders,

    signal,
  };

  if (body !== undefined) {
    requestHeaders["Content-Type"] =
      "application/json";

    options.body =
      JSON.stringify(body);
  }

  let response;

  try {
    response = await fetch(
      `${API_BASE_URL}${path}`,
      options
    );
  } catch (error) {
    if (error.name === "AbortError") {
      throw error;
    }

    throw new ApiError(
      "Cannot connect to FirstGear server. Please check your backend connection."
    );
  }

  if (response.status === 204) {
    return null;
  }

  const contentType =
    response.headers.get(
      "content-type"
    ) || "";

  if (
    !contentType.includes(
      "application/json"
    )
  ) {
    throw new ApiError(
      `Unexpected server response (${response.status}). Check your API configuration.`,
      response.status
    );
  }

  let data;

  try {
    data = await response.json();
  } catch {
    throw new ApiError(
      "Invalid server response.",
      response.status
    );
  }

  if (
    !response.ok ||
    data?.success === false
  ) {
    throw new ApiError(
      data?.message ||
        "Request failed.",

      response.status,

      data
    );
  }

  return data;
}

// =====================================
// SERVER HEALTH
// =====================================

export function getApiHealth(signal) {
  return apiRequest("/health", {
    signal,
  });
}

export default apiRequest;