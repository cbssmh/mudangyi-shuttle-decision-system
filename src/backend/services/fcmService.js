// services/fcmService.js
const { JWT } = require("google-auth-library");
const axios = require("axios");
const path = require("path");
const fs = require("fs");

// 서비스 계정 JSON 파일 경로
const serviceAccountPath = path.join(__dirname, "../config/serviceAccountKey.json");

if (!fs.existsSync(serviceAccountPath)) {
  throw new Error("❌ serviceAccountKey.json 파일이 없습니다. /config 폴더 확인!");
}

const serviceAccount = require(serviceAccountPath);

// Firebase 프로젝트 ID
const PROJECT_ID = serviceAccount.project_id;

// Firebase Messaging Scope
const SCOPES = ["https://www.googleapis.com/auth/firebase.messaging"];

// JWT 클라이언트 생성
const jwtClient = new JWT(
  serviceAccount.client_email,
  null,
  serviceAccount.private_key,
  SCOPES
);

// Access Token 발급
async function getAccessToken() {
  const { access_token } = await jwtClient.authorize();
  return access_token;
}

// 메시지 전송 (HTTP v1)
async function sendNotificationToToken(token, title, body) {
  const accessToken = await getAccessToken();

  const url = `https://fcm.googleapis.com/v1/projects/${PROJECT_ID}/messages:send`;

  const message = {
    message: {
      token: token,
      notification: {
        title,
        body
      }
    }
  };

  const res = await axios.post(url, message, {
    headers: {
      "Authorization": `Bearer ${accessToken}`,
      "Content-Type": "application/json"
    }
  });

  return res.data;
}

module.exports = { sendNotificationToToken };
