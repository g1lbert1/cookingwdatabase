// Config is read from the environment. `npm start` loads .env via node's
// built-in --env-file-if-exists, so there is no dotenv dependency.
// See .env.example for the full list of keys.

const required = (key) => {
  const value = process.env[key];
  if (!value) {
    throw new Error(
      `Missing required environment variable ${key}. Copy .env.example to .env and fill it in.`
    );
  }
  return value;
};

export const isProduction = process.env.NODE_ENV === 'production';

export const mongoConfig = {
  serverUrl: process.env.MONGO_URL || 'mongodb://localhost:27017/',
  database: process.env.MONGO_DB || 'cookingwdatabase'
};

const domain = required('AUTH0_DOMAIN');

export const authConfig = {
  domain,
  audience: required('AUTH0_AUDIENCE'),
  // Auth0 issuers always carry the trailing slash.
  issuer: `https://${domain}/`,
  jwksUri: `https://${domain}/.well-known/jwks.json`,
  // Optional. When unset, nobody is auto-promoted to admin.
  adminEmail: process.env.ADMIN_EMAIL || null
};

export const serverConfig = {
  port: Number(process.env.PORT) || 4000,
  host: process.env.HOST || '0.0.0.0',
  // Comma-separated list of browser origins allowed to call the API.
  // Defaults to the Vite dev server. The API uses bearer tokens, not cookies,
  // so a wildcard would not leak sessions, but it still lets any site drive
  // the API with a token it has obtained and hides misconfigured deployments.
  corsOrigins: (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
  // Requests per IP per window. Generous for a recipe site; tighten if abused.
  rateLimit: {
    windowMs: 15 * 60 * 1000,
    max: Number(process.env.RATE_LIMIT_MAX) || 300
  }
};

// Cloudinary signs admin photo uploads from the recipe form. Optional: when
// unset, the upload mutation returns a clear error and everything else works.
// The secret never leaves the server; the browser only receives a signature.
const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
export const cloudinaryConfig = cloudName
  ? {
      cloudName,
      apiKey: required('CLOUDINARY_API_KEY'),
      apiSecret: required('CLOUDINARY_API_SECRET'),
      // Keeps uploads for this site grouped in the Cloudinary media library.
      folder: process.env.CLOUDINARY_FOLDER || 'cookingwtristan',
      // Signed into every upload request, so Cloudinary rejects anything else
      // before it is stored. No SVG (scriptable) and no GIF (huge, animated).
      allowedFormats: ['jpg', 'png', 'webp', 'heic', 'avif'],
      // Incoming transformation: re-encodes the file (which drops embedded
      // metadata such as GPS and anything smuggled in the container) and caps
      // the stored size, so a 40-megapixel upload is bounded at rest.
      incomingTransformation: 'c_limit,w_2400,h_2400,q_auto:good',
      // Signatures a single user may request per hour. Each signature is good
      // for exactly one stored asset, so this bounds storage growth per user.
      signaturesPerHour: Number(process.env.UPLOAD_SIGNATURES_PER_HOUR) || 20
    }
  : null;

// Claude, for "What can I make?": reads pantry photos and matches recipes.
// Optional: when unset, those mutations return a clear FEATURE_DISABLED
// error and everything else works. The key never leaves the server.
export const anthropicConfig = process.env.ANTHROPIC_API_KEY
  ? {
      apiKey: process.env.ANTHROPIC_API_KEY,
      model: process.env.ANTHROPIC_MODEL || 'claude-opus-5-5',
      // Photo analyses a single user may run per sliding hour. Each one is a
      // paid model call, so this is the per-user spend cap.
      analysesPerHour: Number(process.env.PANTRY_ANALYSES_PER_HOUR) || 10,
      // Photos per analysis. Three is plenty for a fridge, a pantry and a
      // counter, and bounds the tokens one request can cost.
      maxPhotos: 3
    }
  : null;

// Daily sweep of uploaded-but-never-saved photos (see orphanSweep.js). On by
// default only in production: the folder is shared by every environment that
// uses the same Cloudinary account, and a sweep must run against the database
// that owns the folder. Set ORPHAN_SWEEP=on|off to override either way.
export const orphanSweepConfig = {
  enabled: process.env.ORPHAN_SWEEP
    ? process.env.ORPHAN_SWEEP.toLowerCase() === 'on'
    : isProduction,
  // Uploads newer than this are never touched; it is how long a form may sit
  // open with a photo attached before it is at risk.
  graceHours: Number(process.env.ORPHAN_SWEEP_GRACE_HOURS) || 24
};
