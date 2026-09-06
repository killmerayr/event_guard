const axios = require('axios');

const WINDY_API_BASE = 'https://api.windy.com/webcams/api/v3/webcams';
const WINDY_API_KEY = process.env.WINDY_API_KEY || '';

if (!WINDY_API_KEY) {
  console.error('WINDY_API_KEY is not set; Windy requests are disabled');
}

function requireApiKey(res) {
  if (WINDY_API_KEY) return true;
  res.status(503).json({
    success: false,
    status: 503,
    message: 'Windy API is not configured'
  });
  return false;
}

async function proxyWebcams(req, res, next) {
  try {
    if (!requireApiKey(res)) return;
    const params = { ...req.query };
    const url = WINDY_API_BASE;

    const response = await axios.get(url, {
      params,
      headers: {
        'x-windy-api-key': WINDY_API_KEY,
        Accept: 'application/json'
      },
      validateStatus: () => true,
      timeout: 10000
    });

    // Forward status and body
    res.status(response.status).json(response.data);
  } catch (err) {
    next(err);
  }
}

async function proxyWebcamById(req, res, next) {
  try {
    if (!requireApiKey(res)) return;
    const webcamId = req.params.id;
    const url = `${WINDY_API_BASE}/${encodeURIComponent(webcamId)}`;

    const response = await axios.get(url, {
      headers: {
        'x-windy-api-key': WINDY_API_KEY,
        Accept: 'application/json'
      },
      validateStatus: () => true,
      timeout: 10000
    });

    res.status(response.status).json(response.data);
  } catch (err) {
    next(err);
  }
}

module.exports = { proxyWebcams, proxyWebcamById };
