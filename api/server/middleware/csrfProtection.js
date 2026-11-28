const safeMethods = new Set(['GET', 'HEAD', 'OPTIONS']);

const normalizeOrigin = (value) => {
  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
};

const csrfProtection = (req, res, next) => {
  if (safeMethods.has(req.method)) {
    return next();
  }

  const origin = req.get('origin');
  if (!origin) {
    if ((req.cookies?.accessToken || req.cookies?.refreshToken) && !req.get('authorization')) {
      return res.status(403).json({
        success: false,
        status: 403,
        message: 'Origin header is required for cookie-authenticated requests'
      });
    }
    return next();
  }

  const configuredOrigin = normalizeOrigin(process.env.CLIENT_URL || 'http://localhost:5173');
  const forwardedProto = req.get('x-forwarded-proto')?.split(',')[0].trim();
  const forwardedHost = req.get('x-forwarded-host')?.split(',')[0].trim();
  const requestOrigin = normalizeOrigin(
    `${forwardedProto || req.protocol}://${forwardedHost || req.get('host')}`
  );

  if (origin === 'null' || ![configuredOrigin, requestOrigin].includes(normalizeOrigin(origin))) {
    return res.status(403).json({
      success: false,
      status: 403,
      message: 'Request origin is not allowed'
    });
  }

  next();
};

module.exports = csrfProtection;
