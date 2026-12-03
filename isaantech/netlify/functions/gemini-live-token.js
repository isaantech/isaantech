
export const handler = async (event) => {
  try {
    if (event.httpMethod !== "POST") {
      return {
        statusCode: 405,
        body: JSON.stringify({ error: "Method not allowed" })
      };
    }

    const apiKey = process.env.ISAANTECH_GEMINI_API_KEY;

    if (!apiKey) {
      return {
        statusCode: 500,
        body: JSON.stringify({ error: "Gemini API key is missing" })
      };
    }

    const now = Date.now();

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/auth_tokens",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          uses: 1,
          expireTime: new Date(now + 30 * 60 * 1000).toISOString(),
          newSessionExpireTime: new Date(now + 60 * 1000).toISOString(),
          bidiGenerateContentSetup: {
  model: "models/gemini-3.8-live",
  generationConfig: {
    responseModalities: ["AUDIO"]
  }
}
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("Gemini REST token error:", JSON.stringify(data));

      return {
        statusCode: response.status,
        body: JSON.stringify({
          error: data.error?.message || "Token creation failed",
          details: data.error || data
        })
      };
    }

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        token: data.name,
        model: "gemini-3.8-live"
      })
    };

  } catch (error) {
    console.error("Gemini Live error:", error);

    return {
      statusCode: 500,
      body: JSON.stringify({
        error: error.message || "Unexpected error"
      })
    };
  }
};
