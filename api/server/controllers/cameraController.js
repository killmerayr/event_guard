const axios = require('axios');

const fallbackSnapshots = [
  'https://picsum.photos/seed/camera-1/1280/720',
  'https://picsum.photos/seed/camera-2/1280/720',
  'https://picsum.photos/seed/camera-3/1280/720'
];

function pickFallback() {
  return fallbackSnapshots[Math.floor(Math.random() * fallbackSnapshots.length)];
}

function isHtmlResponse(headers, bodySnippet) {
  const contentType = String(headers?.['content-type'] || '').toLowerCase();
  if (contentType.includes('text/html')) return true;
  const snippet = String(bodySnippet || '').toLowerCase();
  return snippet.includes('<html') || snippet.includes('<!doctype html');
}

async function proxyImage(url, res) {
  const resp = await axios.get(url, {
    responseType: 'stream',
    timeout: 6000,
    validateStatus: () => true
  });

  const contentType = String(resp.headers?.['content-type'] || '').toLowerCase();
  if (resp.status !== 200 || contentType.includes('text/html')) {
    throw new Error(`unexpected response from ${url}: ${resp.status} ${contentType || 'no-content-type'}`);
  }

  res.setHeader('Content-Type', resp.headers['content-type'] || 'image/jpeg');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  resp.data.pipe(res);
}

async function tryWebcamNetwork(res) {
  // WebcamNetwork currently redirects to a parked page in our environment.
  // Keep the attempt short and fail fast if it does not return an image.
  const response = await axios.get('https://webcamnetwork.com/api/v1/random', {
    timeout: 4000,
    responseType: 'text',
    validateStatus: () => true
  });

  if (response.status !== 200 || isHtmlResponse(response.headers, response.data)) {
    throw new Error(`webcamnetwork unavailable: status=${response.status}`);
  }

  const mediaUrl = response.data?.snapshot || response.data?.image || response.data?.image_url || response.data?.snapshot_url || response.data?.media?.image;
  if (!mediaUrl) {
    throw new Error('webcamnetwork response did not contain a media URL');
  }

  return proxyImage(mediaUrl, res);
}

async function randomCamera(req, res, next) {
  try {
    await tryWebcamNetwork(res);
  } catch (err) {
    try {
      await proxyImage(pickFallback(), res);
    } catch (fallbackErr) {
      next(err || fallbackErr);
    }
  }
}

async function byId(req, res, next) {
  // WebcamNetwork does not expose a stable public camera-id API in our checks.
  // For now, route specific IDs to the same random source behavior.
  return randomCamera(req, res, next);
}

module.exports = { randomCamera, byId };
