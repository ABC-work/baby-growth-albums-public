const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ASC_BASE = 'https://api.appstoreconnect.apple.com';
const KEY_ID = '5W2GQR4KCS';
const ISSUER_ID = 'ea892b9f-f40a-428e-a573-21e20166909c';
const PRIVATE_KEY_PATH = path.resolve('credentials/ios/AuthKey_5W2GQR4KCS.p8');
const APP_ID = '6765923442';
const APP_STORE_VERSION_ID = '5545c0d2-f47c-4b29-92f2-4361737113e9';
const BUILD_ID = process.env.ASC_BUILD_ID || '09d38df3-1d25-411f-80c6-25ec462150fb';
const SHOULD_SUBMIT = process.env.ASC_SUBMIT_REVIEW === '1';

function base64url(input) {
  return Buffer.from(input).toString('base64url');
}

function makeToken() {
  const privateKey = fs.readFileSync(PRIVATE_KEY_PATH, 'utf8');
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: 'ES256', kid: KEY_ID, typ: 'JWT' };
  const payload = { iss: ISSUER_ID, aud: 'appstoreconnect-v1', iat: now, exp: now + 20 * 60 };
  const input = `${base64url(JSON.stringify(header))}.${base64url(JSON.stringify(payload))}`;
  const signature = crypto.sign('sha256', Buffer.from(input), {
    key: privateKey,
    dsaEncoding: 'ieee-p1363',
  });
  return `${input}.${signature.toString('base64url')}`;
}

async function asc(method, route, body) {
  const res = await fetch(`${ASC_BASE}${route}`, {
    method,
    headers: {
      Authorization: `Bearer ${makeToken()}`,
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  const json = text ? JSON.parse(text) : null;
  if (!res.ok) {
    const message = json?.errors
      ?.map((error) => `${error.status} ${error.code}: ${error.detail || error.title}`)
      .join('\n') || text;
    throw new Error(`${method} ${route} failed\n${message}`);
  }
  return json;
}

async function getReadyReviewSubmission() {
  const response = await asc('GET', `/v1/apps/${APP_ID}/reviewSubmissions?limit=10`);
  const ready = response.data.find((submission) => submission.attributes.state === 'READY_FOR_REVIEW');
  if (ready) return ready.id;

  const created = await asc('POST', '/v1/reviewSubmissions', {
    data: {
      type: 'reviewSubmissions',
      attributes: {
        platform: 'IOS',
      },
      relationships: {
        app: {
          data: {
            type: 'apps',
            id: APP_ID,
          },
        },
      },
    },
  });
  return created.data.id;
}

async function main() {
  await asc('PATCH', `/v1/appStoreVersions/${APP_STORE_VERSION_ID}/relationships/build`, {
    data: {
      type: 'builds',
      id: BUILD_ID,
    },
  });
  console.log(`Associated build ${BUILD_ID} with App Store version ${APP_STORE_VERSION_ID}.`);

  const reviewSubmissionId = await getReadyReviewSubmission();
  console.log(`Review submission: ${reviewSubmissionId}`);

  await asc('POST', '/v1/reviewSubmissionItems', {
    data: {
      type: 'reviewSubmissionItems',
      relationships: {
        reviewSubmission: {
          data: {
            type: 'reviewSubmissions',
            id: reviewSubmissionId,
          },
        },
        appStoreVersion: {
          data: {
            type: 'appStoreVersions',
            id: APP_STORE_VERSION_ID,
          },
        },
      },
    },
  }).catch((error) => {
    if (!String(error.message).includes('ENTITY_ERROR.ATTRIBUTE.INVALID')) {
      throw error;
    }
    console.log('Review submission item already exists.');
  });

  if (!SHOULD_SUBMIT) {
    console.log('Review submission was prepared but not submitted. Set ASC_SUBMIT_REVIEW=1 to submit after App Privacy and Resolution Center are clear.');
    return;
  }

  const submitted = await asc('PATCH', `/v1/reviewSubmissions/${reviewSubmissionId}`, {
    data: {
      type: 'reviewSubmissions',
      id: reviewSubmissionId,
      attributes: {
        submitted: true,
      },
    },
  });
  console.log(`Submitted review submission. State: ${submitted.data.attributes.state}`);

  const version = await asc(
    'GET',
    `/v1/appStoreVersions/${APP_STORE_VERSION_ID}?fields[appStoreVersions]=appStoreState,versionString`
  );
  console.log(`Version ${version.data.attributes.versionString}: ${version.data.attributes.appStoreState}`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
