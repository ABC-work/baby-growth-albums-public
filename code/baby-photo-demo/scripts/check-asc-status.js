const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ASC_BASE = 'https://api.appstoreconnect.apple.com';
const KEY_ID = '5W2GQR4KCS';
const ISSUER_ID = 'ea892b9f-f40a-428e-a573-21e20166909c';
const PRIVATE_KEY_PATH = path.resolve('credentials/ios/AuthKey_5W2GQR4KCS.p8');
const APP_ID = '6765923442';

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

async function asc(method, route) {
  const res = await fetch(`${ASC_BASE}${route}`, {
    method,
    headers: {
      Authorization: `Bearer ${makeToken()}`,
      'Content-Type': 'application/json',
    },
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

async function main() {
  const versions = await asc(
    'GET',
    `/v1/apps/${APP_ID}/appStoreVersions?filter[platform]=IOS&limit=5&include=build`
  );

  console.log('App Store versions:');
  for (const version of versions.data) {
    const buildId = version.relationships?.build?.data?.id || 'none';
    const build = versions.included?.find((item) => item.type === 'builds' && item.id === buildId);
    const buildLabel = build
      ? `${build.attributes.version} (${build.attributes.buildNumber}) ${build.attributes.processingState}`
      : 'unknown';
    console.log(
      `- ${version.id} ${version.attributes.versionString} ${version.attributes.appStoreState} build=${buildId} ${buildLabel}`
    );
  }

  const editableVersion = versions.data.find((version) =>
    ['PREPARE_FOR_SUBMISSION', 'DEVELOPER_REJECTED', 'REJECTED', 'INVALID_BINARY'].includes(
      version.attributes.appStoreState
    )
  );

  if (!editableVersion) return;

  const builds = await asc(
    'GET',
    `/v1/builds?filter[app]=${APP_ID}&limit=10`
  ).catch((error) => {
    console.log(error.message);
    return null;
  });
  if (builds?.data?.length) {
    console.log('Builds:');
    for (const build of builds.data) {
      console.log(
        `- ${build.id} ${build.attributes.version} ${build.attributes.processingState} uploaded=${build.attributes.uploadedDate}`
      );
    }
  }

  const localization = await asc(
    'GET',
    `/v1/appStoreVersions/${editableVersion.id}/appStoreVersionLocalizations?limit=10`
  );
  console.log('Localizations:');
  for (const item of localization.data) {
    console.log(`- ${item.id} ${item.attributes.locale}`);
  }

  for (const item of localization.data) {
    const screenshotSets = await asc(
      'GET',
      `/v1/appStoreVersionLocalizations/${item.id}/appScreenshotSets?limit=20`
    );
    console.log(`Screenshot sets for ${item.attributes.locale}: ${screenshotSets.data.length}`);
    for (const set of screenshotSets.data) {
      const screenshots = await asc('GET', `/v1/appScreenshotSets/${set.id}/appScreenshots?limit=10`);
      console.log(`- ${set.attributes.screenshotDisplayType}: ${screenshots.data.length}`);
    }
  }

  const reviewDetails = await asc(
    'GET',
    `/v1/appStoreVersions/${editableVersion.id}/appStoreReviewDetail`
  ).catch((error) => {
    console.log(error.message);
    return null;
  });
  if (reviewDetails?.data) {
    console.log(`Review detail: ${reviewDetails.data.id}`);
  }

  const submissions = await asc('GET', `/v1/apps/${APP_ID}/reviewSubmissions?limit=10`).catch((error) => {
    console.log(error.message);
    return null;
  });
  if (submissions?.data?.length) {
    console.log('Review submissions:');
    for (const submission of submissions.data) {
      console.log(`- ${submission.id} ${submission.attributes.state}`);
      const items = await asc('GET', `/v1/reviewSubmissions/${submission.id}/items?limit=20`).catch(
        (error) => {
          console.log(error.message);
          return null;
        }
      );
      for (const item of items?.data || []) {
        console.log(`  - item ${item.id} ${item.attributes.state || ''}`);
        const itemDetail = await asc('GET', `/v1/reviewSubmissionItems/${item.id}`).catch((error) => {
          console.log(error.message);
          return null;
        });
        if (itemDetail?.data) {
          console.log(JSON.stringify(itemDetail.data, null, 2));
        }
      }
    }
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
