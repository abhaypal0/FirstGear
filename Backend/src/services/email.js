import "dotenv/config";
import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  streamTransport: true,
  buffer: true,
  newline: "windows",
});

const getAccessToken = async () => {
  const response = await fetch(
    "https://oauth2.googleapis.com/token",
    {
      method: "POST",
      body: new URLSearchParams({
        client_id: process.env.GOOGLE_CLIENT_ID,
        client_secret: process.env.GOOGLE_CLIENT_SECRET,
        refresh_token: process.env.GOOGLE_REFRESH_TOKEN,
        grant_type: "refresh_token",
      }),
    }
  );

  const data = await response.json();

  if (!response.ok || !data.access_token) {
    throw new Error(
      `Google OAuth error: ${data.error || response.status}`
    );
  }

  return data.access_token;
};

const sendEmail = async (to, subject, text, html) => {
  try {
    const accessToken = await getAccessToken();

    const message = await transporter.sendMail({
      from: `"FirstGear" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      text,
      html,
    });

    const response = await fetch(
      "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          raw: message.message.toString("base64url"),
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.error?.message || `Gmail API error: ${response.status}`
      );
    }

    console.log("Email sent successfully:", data.id);

    return {
      ...data,
      messageId: data.id,
    };
  } catch (error) {
    console.error("Email sending failed:", error.message);
    throw error;
  }
};

export { transporter, sendEmail };