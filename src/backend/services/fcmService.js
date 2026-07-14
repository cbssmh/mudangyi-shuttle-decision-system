const { JWT } = require("google-auth-library");
const axios = require("axios");
const path = require("path");
const fs = require("fs");
const AppError = require('../errors/AppError');
const logger = require('../utils/logger');

const serviceAccountPath = path.join(__dirname, "../config/serviceAccountKey.json");

const FCM_STATUS = {
  ENABLED: 'enabled',
  DISABLED: 'disabled',
  UNAVAILABLE: 'unavailable'
};

const isFcmEnabledByEnv = () => process.env.FCM_ENABLED === 'true';

let fcmState = {
  status: isFcmEnabledByEnv() ? FCM_STATUS.ENABLED : FCM_STATUS.DISABLED,
  code: isFcmEnabledByEnv() ? null : 'NOTIFICATION_DISABLED',
  message: isFcmEnabledByEnv()
    ? 'Firebase Cloud Messaging is enabled.'
    : 'Firebase Cloud Messaging is disabled by configuration.',
  jwtClient: null,
  projectId: null
};

function initializeFcm() {
  if (!isFcmEnabledByEnv()) {
    fcmState = {
      status: FCM_STATUS.DISABLED,
      code: 'NOTIFICATION_DISABLED',
      message: 'Firebase Cloud Messaging is disabled by configuration.',
      jwtClient: null,
      projectId: null
    };
    logger.info('notification.disabled', 'Firebase Cloud Messaging is disabled.');
    return fcmState;
  }

  try {
    if (!fs.existsSync(serviceAccountPath)) {
      throw new Error('service account file not found');
    }

    delete require.cache[require.resolve(serviceAccountPath)];
    const serviceAccount = require(serviceAccountPath);
    if (!serviceAccount.project_id || !serviceAccount.client_email || !serviceAccount.private_key) {
      throw new Error('service account is incomplete');
    }

    const scopes = ["https://www.googleapis.com/auth/firebase.messaging"];

    fcmState = {
      status: FCM_STATUS.ENABLED,
      code: null,
      message: 'Firebase Cloud Messaging is available.',
      jwtClient: new JWT(
        serviceAccount.client_email,
        null,
        serviceAccount.private_key,
        scopes
      ),
      projectId: serviceAccount.project_id
    };

    return fcmState;
  } catch (error) {
    fcmState = {
      status: FCM_STATUS.UNAVAILABLE,
      code: 'NOTIFICATION_UNAVAILABLE',
      message: 'Firebase Cloud Messaging is enabled but unavailable.',
      jwtClient: null,
      projectId: null
    };
    logger.error('firebase.initialization_failed', 'Firebase initialization failed.', {
      reason: error.code || 'initialization_failed'
    });
    return fcmState;
  }
}

function getFcmState() {
  return fcmState;
}

function assertFcmAvailable() {
  if (fcmState.status === FCM_STATUS.ENABLED && fcmState.jwtClient && fcmState.projectId) {
    return;
  }

  const statusCode = fcmState.status === FCM_STATUS.DISABLED ? 503 : 503;
  throw new AppError(fcmState.message, statusCode, fcmState.code);
}

async function getAccessToken() {
  assertFcmAvailable();
  const { access_token } = await fcmState.jwtClient.authorize();
  return access_token;
}

async function sendNotificationToToken(token, title, body) {
  assertFcmAvailable();
  const accessToken = await getAccessToken();

  const url = `https://fcm.googleapis.com/v1/projects/${fcmState.projectId}/messages:send`;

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

initializeFcm();

module.exports = {
  FCM_STATUS,
  getFcmState,
  initializeFcm,
  sendNotificationToToken
};
