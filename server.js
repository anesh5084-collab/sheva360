require("dotenv").config();

const path = require("path");
const fs = require("fs");
const express = require("express");
const mongoose = require("mongoose");
const session = require("express-session");
const MongoStore = require("connect-mongo");
const bcrypt = require("bcryptjs");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const User = require("./models/User");
const Contact = require("./models/Contact");

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const ROOT = __dirname;

if (!process.env.MONGODB_URI || !process.env.SESSION_SECRET) {
  throw new Error("MONGODB_URI and SESSION_SECRET must be set in the environment.");
}

if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

app.disable("x-powered-by");
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.urlencoded({ extended: false, limit: "20kb" }));
app.use(express.json({ limit: "5mb" }));

app.use(
  session({
    name: "seva360.sid",
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({
      mongoUrl: process.env.MONGODB_URI,
      collectionName: "sessions",
      ttl: 30 * 24 * 60 * 60
    }),
    rolling: true,
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 30 * 24 * 60 * 60 * 1000
    }
  })
);


const LOCATION_CATALOG = {
  "Andhra Pradesh": {
    "Anantapur": [
      "Anantapur One Town",
      "Anantapur Two Town"
    ],
    "Visakhapatnam": [
      "MVP Colony",
      "Gajuwaka"
    ]
  },
  "Arunachal Pradesh": {
    "Itanagar Capital Complex": [
      "Itanagar",
      "Naharlagun"
    ],
    "Papum Pare": [
      "Doimukh",
      "Sagalee"
    ]
  },
  "Assam": {
    "Kamrup Metropolitan": [
      "Dispur",
      "Paltan Bazar"
    ],
    "Dibrugarh": [
      "Dibrugarh Sadar",
      "Chabua"
    ]
  },
  "Bihar": {
    "Patna": [
      "Kotwali",
      "Gandhi Maidan"
    ],
    "Gaya": [
      "Civil Lines",
      "Rampur"
    ]
  },
  "Chhattisgarh": {
    "Raipur": [
      "Civil Lines",
      "Telibandha"
    ],
    "Durg": [
      "Durg",
      "Bhilai Nagar"
    ]
  },
  "Goa": {
    "North Goa": [
      "Panaji",
      "Mapusa"
    ],
    "South Goa": [
      "Margao",
      "Vasco"
    ]
  },
  "Gujarat": {
    "Ahmedabad": [
      "Navrangpura",
      "Maninagar"
    ],
    "Surat": [
      "Adajan",
      "Varachha"
    ]
  },
  "Haryana": {
    "Gurugram": [
      "Sector 14",
      "Cyber City"
    ],
    "Faridabad": [
      "Central",
      "NIT"
    ]
  },
  "Himachal Pradesh": {
    "Shimla": [
      "Sadar",
      "New Shimla"
    ],
    "Kangra": [
      "Dharamshala",
      "Palampur"
    ]
  },
  "Jharkhand": {
    "Ranchi": [
      "Kotwali",
      "Lalpur"
    ],
    "Dhanbad": [
      "Bank More",
      "Saraidhela"
    ]
  },
  "Karnataka": {
    "Bengaluru Urban": [
      "Cubbon Park",
      "Indiranagar"
    ],
    "Mysuru": [
      "Devaraja",
      "Nazarbad"
    ]
  },
  "Kerala": {
    "Thiruvananthapuram": [
      "Museum",
      "Fort"
    ],
    "Ernakulam": [
      "Central",
      "Kalamassery"
    ]
  },
  "Madhya Pradesh": {
    "Bhopal": [
      "Jahangirabad",
      "TT Nagar",
      "MP Nagar",
      "Kolar"
    ],
    "Indore": [
      "Tukoganj",
      "Vijay Nagar",
      "Lasudia"
    ],
    "Jabalpur": [
      "Kotwali",
      "Civil Lines"
    ],
    "Gwalior": [
      "Inderganj",
      "Thatipur"
    ]
  },
  "Maharashtra": {
    "Mumbai City": [
      "Colaba",
      "Azad Maidan"
    ],
    "Pune": [
      "Shivajinagar",
      "Koregaon Park"
    ],
    "Nagpur": [
      "Sitabuldi",
      "Sadar"
    ]
  },
  "Manipur": {
    "Imphal West": [
      "Imphal",
      "Lamphel"
    ],
    "Imphal East": [
      "Porompat",
      "Heingang"
    ]
  },
  "Meghalaya": {
    "East Khasi Hills": [
      "Laitumkhrah",
      "Sadar"
    ],
    "West Garo Hills": [
      "Tura",
      "Rongram"
    ]
  },
  "Mizoram": {
    "Aizawl": [
      "Aizawl",
      "Bawngkawn"
    ],
    "Lunglei": [
      "Lunglei",
      "Hnahthial"
    ]
  },
  "Nagaland": {
    "Kohima": [
      "Kohima North",
      "Kohima South"
    ],
    "Dimapur": [
      "Dimapur",
      "East Police Station"
    ]
  },
  "Odisha": {
    "Khordha": [
      "Capital",
      "Khandagiri"
    ],
    "Cuttack": [
      "Cantonment",
      "Mangalabag"
    ]
  },
  "Punjab": {
    "Amritsar": [
      "Civil Lines",
      "Sultanwind"
    ],
    "Ludhiana": [
      "Division No. 5",
      "Sarabha Nagar"
    ]
  },
  "Rajasthan": {
    "Jaipur": [
      "Ashok Nagar",
      "Vidhayakpuri"
    ],
    "Jodhpur": [
      "Sardarpura",
      "Shastri Nagar"
    ]
  },
  "Sikkim": {
    "Gangtok": [
      "Sadar",
      "Deorali"
    ],
    "Namchi": [
      "Namchi",
      "Jorethang"
    ]
  },
  "Tamil Nadu": {
    "Chennai": [
      "Egmore",
      "Adyar"
    ],
    "Coimbatore": [
      "Race Course",
      "Peelamedu"
    ]
  },
  "Telangana": {
    "Hyderabad": [
      "Abids",
      "Banjara Hills"
    ],
    "Warangal": [
      "Hanamkonda",
      "Warangal"
    ]
  },
  "Tripura": {
    "West Tripura": [
      "West Agartala",
      "East Agartala"
    ],
    "Dhalai": [
      "Ambassa",
      "Gandacherra"
    ]
  },
  "Uttar Pradesh": {
    "Kanpur Nagar": [
      "Kotwali",
      "Swaroop Nagar",
      "Govind Nagar",
      "Kalyanpur"
    ],
    "Lucknow": [
      "Hazratganj",
      "Gomti Nagar",
      "Aliganj"
    ],
    "Varanasi": [
      "Chetganj",
      "Bhelupur"
    ],
    "Prayagraj": [
      "Civil Lines",
      "Dhoomanganj"
    ]
  },
  "Uttarakhand": {
    "Dehradun": [
      "Dalanwala",
      "Rajpur"
    ],
    "Haridwar": [
      "Jwalapur",
      "Ranipur"
    ]
  },
  "West Bengal": {
    "Kolkata": [
      "Park Street",
      "Bhowanipore"
    ],
    "Howrah": [
      "Howrah",
      "Shibpur"
    ]
  },
  "Andaman and Nicobar Islands": {
    "South Andaman": [
      "Aberdeen",
      "Chatham"
    ],
    "North and Middle Andaman": [
      "Mayabunder",
      "Rangat"
    ]
  },
  "Chandigarh": {
    "Chandigarh": [
      "Sector 17",
      "Sector 34"
    ]
  },
  "Dadra and Nagar Haveli and Daman and Diu": {
    "Dadra and Nagar Haveli": [
      "Silvassa",
      "Khanvel"
    ],
    "Daman": [
      "Daman",
      "Moti Daman"
    ]
  },
  "Delhi": {
    "Central Delhi": [
      "Darya Ganj",
      "Paharganj"
    ],
    "South Delhi": [
      "Hauz Khas",
      "Mehrauli"
    ],
    "New Delhi": [
      "Connaught Place",
      "Chanakyapuri"
    ]
  },
  "Jammu and Kashmir": {
    "Srinagar": [
      "Kothibagh",
      "Rajbagh"
    ],
    "Jammu": [
      "Gandhi Nagar",
      "Bakshi Nagar"
    ]
  },
  "Ladakh": {
    "Leh": [
      "Leh",
      "Choglamsar"
    ],
    "Kargil": [
      "Kargil",
      "Sankoo"
    ]
  },
  "Lakshadweep": {
    "Lakshadweep": [
      "Kavaratti",
      "Agatti"
    ]
  },
  "Puducherry": {
    "Puducherry": [
      "Grand Bazaar",
      "Muthialpet"
    ],
    "Karaikal": [
      "Karaikal",
      "Thirunallar"
    ]
  }
};
app.get("/api/locations", (req, res) => res.json(LOCATION_CATALOG));

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: "Too many login attempts. Please try again after 15 minutes."
});

async function requireAuth(req, res, next) {
  try {
    if (!req.session.userId) {
      return res.status(401).json({ error: "Login required" });
    }

    const user = await User.findById(req.session.userId).select(
      "username role fullName phone isActive allowedForMap location adminId state district policeStation approvalStatus approvedBy rejectedReason profileMessage profileMessageUpdatedAt profileThought profileThoughtUpdatedAt expertise"
    );

    if (!user || !user.isActive || user.approvalStatus === "pending" || user.approvalStatus === "rejected") {
      req.session.destroy(() => {});
      return res.status(401).json({ error: "Account unavailable. Please login again." });
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: "You are not allowed to access this resource." });
    }
    next();
  };
}

function sendPage(fileName) {
  return (req, res) => {
    // Authenticated application pages must always load the current deployed HTML/JS.
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");
    res.sendFile(path.join(ROOT, fileName));
  };
}

// Public PWA shell assets. These files contain no user records or credentials.
app.get("/assets/seva360-intro.gif", (req, res) => {
  res.type("gif");
  res.setHeader("Cache-Control", "public, max-age=3600");
  res.sendFile(path.join(ROOT, "assets", "seva360-intro.gif"));
});
app.get("/sw.js", (req, res) => {
  res.setHeader("Service-Worker-Allowed", "/");
  res.sendFile(path.join(ROOT, "sw.js"));
});
app.get("/offline-db.js", (req, res) => res.sendFile(path.join(ROOT, "offline-db.js")));
// Serve ONNX Runtime Web assets locally for Piper TTS (avoid third-party WASM CDN failures).
app.use("/vendor/onnxruntime-web", express.static(path.dirname(require.resolve("onnxruntime-web")), { fallthrough: false, maxAge: "1d" }));
// Piper phonemizer assets are loaded from the package CDN; no Node package entry is required.
app.get("/api/tts/model/priyamvada/:file", requireAuth, requireRole("sho"), async (req, res) => {
  try {
    const allowed = new Set(["hi_IN-priyamvada-medium.onnx", "hi_IN-priyamvada-medium.onnx.json"]);
    const file = String(req.params.file || "");
    if (!allowed.has(file)) return res.status(404).json({ error: "Voice model file not allowed", file });
    const upstreamUrl = "https://huggingface.co/rhasspy/piper-voices/resolve/main/hi/hi_IN/priyamvada/medium/" + file + "?download=true";
    const upstream = await fetch(upstreamUrl, { headers: { "User-Agent": "Seva360-TTS/1.0", "Accept": file.endsWith(".json") ? "application/json" : "application/octet-stream" }, redirect: "follow", signal: AbortSignal.timeout(180000) });
    const body = Buffer.from(await upstream.arrayBuffer());
    const expected = file.endsWith(".json")
      ? { bytes: 4973, md5: "599ca4dc5d421a9c66692433f618e080" }
      : { bytes: 63516050, md5: "7d5e20c2d1e72de8ed772f222e679626" };
    const actualMd5 = require("crypto").createHash("md5").update(body).digest("hex");
    const looksLikeError = body.subarray(0, 160).toString("utf8").toLowerCase().includes("entry not found");
    if (!upstream.ok || looksLikeError || body.length !== expected.bytes || actualMd5 !== expected.md5 || (file.endsWith(".json") && !body.toString("utf8").trimStart().startsWith("{"))) {
      return res.status(502).json({
        error: "Official voice model failed integrity validation; invalid or incomplete file was blocked.",
        upstreamStatus: upstream.status,
        contentType: upstream.headers.get("content-type"),
        expectedBytes: expected.bytes,
        receivedBytes: body.length,
        expectedMd5: expected.md5,
        receivedMd5: actualMd5,
        finalUrl: upstream.url
      });
    }
    res.set("Content-Type", file.endsWith(".json") ? "application/json" : "application/octet-stream");
    res.set("Cache-Control", "public, max-age=31536000, immutable");
    res.set("Content-Length", String(body.length));
    return res.status(200).send(body);
  } catch (error) {
    return res.status(502).json({ error: "Voice model proxy failed", detail: error.message });
  }
});
app.get("/api/tts/diagnostics", requireAuth, requireRole("sho"), (req, res) => {
  const checks = [];
  const check = (label, file) => {
    try {
      const stat = fs.statSync(file);
      checks.push({ label, exists: stat.isFile(), bytes: stat.isFile() ? stat.size : 0 });
    } catch (error) {
      checks.push({ label, exists: false, error: error.code || "NOT_FOUND" });
    }
  };
  let ortDir = "";
  let piperDir = "";
  try { ortDir = path.dirname(require.resolve("onnxruntime-web")); } catch (error) {}

  for (const file of ["ort-wasm-simd-threaded.wasm", "ort-wasm-simd.wasm", "ort-wasm.wasm", "ort-wasm-simd-threaded.mjs", "ort-wasm-simd.mjs", "ort-wasm.mjs"]) {
    check("onnx/" + file, path.join(ortDir, file));
  }

  res.json({ ok: checks.every(item => item.exists), checks, piperAssets: "loaded from CDN by browser" });
});
app.get("/manifest.webmanifest", (req, res) => res.sendFile(path.join(ROOT, "manifest.webmanifest")));
app.get("/offline.html", (req, res) => res.sendFile(path.join(ROOT, "offline.html")));

// Login page is public. Do not expose the repository directory using express.static().
app.get("/", (req, res) => res.sendFile(path.join(ROOT, "index.html")));
app.get("/index.html", (req, res) => res.sendFile(path.join(ROOT, "index.html")));

app.post("/login", loginLimiter, async (req, res, next) => {
  try {
    const username = String(req.body.username || "").trim();
    const password = String(req.body.password || "");

    if (!username || !password || username.length > 50 || password.length > 200) {
      return res.status(400).send("Invalid username or password.");
    }

    const user = await User.findOne({ username }).select("+passwordHash");
    const valid = user && user.isActive && user.approvalStatus !== "pending" && user.approvalStatus !== "rejected" && await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).send("Username or password is incorrect.");
    }

    req.session.regenerate((sessionError) => {
      if (sessionError) return next(sessionError);
      req.session.userId = user._id.toString();
      req.session.save((saveError) => {
        if (saveError) return next(saveError);
        const destinations = {
          administration: "/administration.html",
          sho: "/sho.html",
          admin: "/admin.html",
          hcm: "/hcm.html",
          user: "/user.html",
          reader: "/user.html"
        };
        return res.redirect(303, user.mustChangePassword ? "/change-password.html" : destinations[user.role]);
      });
    });
  } catch (error) {
    next(error);
  }
});

// Per-user Pending Tracker dashboard layouts (saved in MongoDB, separate from sheet records).
app.get("/api/pending/dashboard-configs", requireAuth, async (req, res, next) => {
  try {
    const moduleId = String(req.query.moduleId || "").trim();
    if (!/^[a-zA-Z0-9_-]{1,100}$/.test(moduleId)) return res.status(400).json({error:"Invalid category id."});
    const account = await User.findById(req.session.userId).select("pendingDashboardConfigs").lean();
    if (!account) return res.status(401).json({error:"Login session expired. Please login again."});
    const item = (account?.pendingDashboardConfigs || []).find(x => x.moduleId === moduleId);
    res.set("Cache-Control", "no-store");
    res.json({moduleId, configs:Array.isArray(item?.configs) ? item.configs : []});
  } catch (error) { next(error); }
});
app.put("/api/pending/dashboard-configs", requireAuth, async (req, res, next) => {
  try {
    const moduleId = String(req.body.moduleId || "").trim();
    const configs = req.body.configs;
    if (!/^[a-zA-Z0-9_-]{1,100}$/.test(moduleId)) return res.status(400).json({error:"Invalid category id."});
    if (!Array.isArray(configs) || configs.length > 100) return res.status(400).json({error:"Dashboard boxes ki list invalid hai."});
    const seen = new Set();
    const safeConfigs = configs.map(cfg => {
      if (!cfg || typeof cfg !== "object" || Array.isArray(cfg)) throw Object.assign(new Error("Dashboard box invalid hai."), {status:400});
      const id = String(cfg.id || "");
      const columnId = String(cfg.columnId || "");
      const metric = String(cfg.metric || "");
      const title = String(cfg.title || "").trim();
      const filterValue = String(cfg.filterValue || "");
      if (!/^[a-zA-Z0-9_-]{1,100}$/.test(id) || seen.has(id)) throw Object.assign(new Error("Dashboard box ID invalid ya duplicate hai."), {status:400});
      if (!/^[a-zA-Z0-9_-]{1,100}$/.test(columnId) && columnId !== "__status__") throw Object.assign(new Error("Dashboard column invalid hai."), {status:400});
      if (!["filter","sum","count","average","unique"].includes(metric)) throw Object.assign(new Error("Dashboard metric invalid hai."), {status:400});
      if (!title || title.length > 120 || filterValue.length > 500) throw Object.assign(new Error("Dashboard box title ya filter value invalid hai."), {status:400});
      if (metric === "filter" && !filterValue) throw Object.assign(new Error("Filter value required hai."), {status:400});
      seen.add(id);
      return {id,columnId,metric,title,filterValue};
    });
    const account = await User.findById(req.session.userId);
    if (!account) return res.status(401).json({error:"Login session expired. Please login again."});
    const current = Array.isArray(account.pendingDashboardConfigs) ? account.pendingDashboardConfigs : [];
    account.pendingDashboardConfigs = [
      ...current.filter(x => x.moduleId !== moduleId),
      {moduleId, configs:safeConfigs, updatedAt:new Date()}
    ];
    await account.save();
    res.set("Cache-Control", "no-store");
    res.json({success:true,moduleId,configs:safeConfigs});
  } catch (error) { next(error); }
});

// Pending Tracker Google OAuth. Tokens are kept only in the authenticated server session;
// Pending categories and records will be stored in the user's own Google Spreadsheet.
const crypto = require("crypto");
const { google } = require("googleapis");
function pendingGoogleOAuthClient() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri = process.env.GOOGLE_REDIRECT_URI;
  if (!clientId || !clientSecret || !redirectUri) {
    const error = new Error("Google Sheets connection is not configured yet.");
    error.status = 503;
    throw error;
  }
  return new google.auth.OAuth2(clientId, clientSecret, redirectUri);
}
app.get("/api/pending/google/connect", requireAuth, (req, res, next) => {
  try {
    const oauth2Client = pendingGoogleOAuthClient();
    const state = crypto.randomBytes(32).toString("hex");
    req.session.pendingGoogleOAuthState = state;
    req.session.save((error) => {
      if (error) return next(error);
      const url = oauth2Client.generateAuthUrl({
        access_type: "offline",
        prompt: "consent",
        include_granted_scopes: true,
        scope: ["https://www.googleapis.com/auth/drive.file"],
        state
      });
      res.redirect(url);
    });
  } catch (error) { next(error); }
});
app.get("/api/pending/google/callback", requireAuth, async (req, res, next) => {
  try {
    const expectedState = req.session.pendingGoogleOAuthState;
    delete req.session.pendingGoogleOAuthState;
    if (!expectedState || !req.query.state || req.query.state !== expectedState) {
      return res.status(400).send("Google authorization state verification failed. Please try again.");
    }
    if (req.query.error) return res.status(400).send("Google authorization was not completed. Return to Pending Tracker and try again.");
    const code = String(req.query.code || "");
    if (!code || code.length > 4096) return res.status(400).send("Google authorization code is missing.");
    const oauth2Client = pendingGoogleOAuthClient();
    const { tokens } = await oauth2Client.getToken(code);
    if (!tokens.access_token) return res.status(502).send("Google did not provide an access token.");
    req.session.pendingGoogleTokens = {
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token || req.session.pendingGoogleTokens?.refresh_token || null,
      expiry_date: tokens.expiry_date || null,
      scope: tokens.scope || "https://www.googleapis.com/auth/drive.file",
      token_type: tokens.token_type || "Bearer"
    };
    req.session.save((error) => {
      if (error) return next(error);
      res.redirect("/pending.html?google=connected");
    });
  } catch (error) { next(error); }
});
app.get("/api/pending/google/picker-config", requireAuth, async (req, res, next) => {
  try {
    const apiKey = process.env.GOOGLE_PICKER_API_KEY;
    const appId = process.env.GOOGLE_PROJECT_NUMBER;
    if (!apiKey || !appId) return res.status(503).json({ error: "Google Picker is not configured." });
    const saved = req.session.pendingGoogleTokens;
    if (!saved?.access_token) return res.status(401).json({ error: "Connect your Google account first." });
    const oauth2Client = pendingGoogleOAuthClient();
    oauth2Client.setCredentials(saved);
    const access = await oauth2Client.getAccessToken();
    if (!access?.token) return res.status(401).json({ error: "Google session expired. Reconnect your Google account." });
    req.session.pendingGoogleTokens = { ...saved, access_token: access.token, expiry_date: oauth2Client.credentials.expiry_date || saved.expiry_date };
    req.session.save((error) => {
      if (error) return next(error);
      res.set("Cache-Control", "no-store");
      res.json({ apiKey, appId, accessToken: access.token });
    });
  } catch (error) { next(error); }
});
// Multiple Google Sheets per Seva360 account. Only spreadsheet metadata is stored in MongoDB.
async function pendingGoogleDrive(req) {
  const saved = req.session.pendingGoogleTokens;
  if (!saved?.access_token) { const error = new Error("Connect your Google account first."); error.status = 401; throw error; }
  const oauth2Client = pendingGoogleOAuthClient();
  oauth2Client.setCredentials(saved);
  const access = await oauth2Client.getAccessToken();
  if (!access?.token) { const error = new Error("Google session expired. Reconnect your Google account."); error.status = 401; throw error; }
  req.session.pendingGoogleTokens = { ...saved, access_token: access.token, expiry_date: oauth2Client.credentials.expiry_date || saved.expiry_date };
  return google.drive({ version: "v3", auth: oauth2Client });
}
app.get("/api/pending/google/sheets", requireAuth, async (req, res, next) => {
  try {
    const account = await User.findById(req.user._id)
      .select("pendingTrackerSheets pendingTrackerSelectedSheetId").lean();
    res.set("Cache-Control", "no-store");
    res.json({
      sheets: Array.isArray(account?.pendingTrackerSheets) ? account.pendingTrackerSheets : [],
      selectedSheetId: account?.pendingTrackerSelectedSheetId || null
    });
  } catch (error) { next(error); }
});
app.post("/api/pending/google/sheets", requireAuth, async (req, res, next) => {
  try {
    const fileId = String(req.body.fileId || "").trim();
    const suppliedName = String(req.body.name || "").trim().slice(0, 200);
    if (!/^[a-zA-Z0-9_-]{10,200}$/.test(fileId)) return res.status(400).json({ error: "Invalid Google Spreadsheet ID." });
    const drive = await pendingGoogleDrive(req);
    const result = await drive.files.get({ fileId, fields: "id,name,mimeType,capabilities(canEdit)", supportsAllDrives: true });
    const file = result.data;
    if (file.mimeType !== "application/vnd.google-apps.spreadsheet") return res.status(400).json({ error: "Selected file is not a Google Spreadsheet." });
    const account = await User.findById(req.user._id).select("pendingTrackerSheets pendingTrackerSelectedSheetId");
    if (!account) return res.status(401).json({ error: "Account not found." });
    const sheets = (account.pendingTrackerSheets || []).map(item => ({
      fileId: item.fileId, name: item.name || "", canEdit: Boolean(item.canEdit), addedAt: item.addedAt || new Date()
    }));
    const existingIndex = sheets.findIndex(item => item.fileId === fileId);
    const savedItem = {
      fileId,
      name: file.name || suppliedName || (existingIndex >= 0 ? sheets[existingIndex].name : "Google Spreadsheet"),
      canEdit: Boolean(file.capabilities?.canEdit),
      addedAt: existingIndex >= 0 ? sheets[existingIndex].addedAt : new Date()
    };
    if (existingIndex >= 0) sheets[existingIndex] = savedItem;
    else {
      if (sheets.length >= 20) return res.status(400).json({ error: "You can connect up to 20 spreadsheets." });
      sheets.push(savedItem);
    }
    const updated = await User.findByIdAndUpdate(
      req.user._id,
      { $set: { pendingTrackerSheets: sheets, pendingTrackerSelectedSheetId: fileId } },
      { new: true, runValidators: true }
    ).select("pendingTrackerSheets pendingTrackerSelectedSheetId").lean();
    if (!updated || !(updated.pendingTrackerSheets || []).some(item => item.fileId === fileId)) {
      return res.status(500).json({ error: "Spreadsheet metadata database mein save verify nahi ho paya. Dobara try karein." });
    }
    res.set("Cache-Control", "no-store");
    res.json({ success: true, sheets: updated.pendingTrackerSheets, selectedSheetId: updated.pendingTrackerSelectedSheetId });
  } catch (error) {
    if (error.code === 404 || error.code === 403) return res.status(403).json({ error: "This Google account cannot access the selected spreadsheet. Check sharing permissions and reconnect." });
    next(error);
  }
});
app.put("/api/pending/google/sheets/selected", requireAuth, async (req, res, next) => {
  try {
    const fileId = String(req.body.fileId || "").trim();
    const account = await User.findById(req.user._id);
    const sheet = account?.pendingTrackerSheets?.find(item => item.fileId === fileId);
    if (!sheet) return res.status(404).json({ error: "Spreadsheet is not connected to this Seva360 account." });
    account.pendingTrackerSelectedSheetId = fileId;
    await account.save();
    res.json({ success: true, selectedSheetId: fileId });
  } catch (error) { next(error); }
});
app.delete("/api/pending/google/sheets/:fileId", requireAuth, async (req, res, next) => {
  try {
    const fileId = String(req.params.fileId || "");
    const account = await User.findById(req.user._id);
    if (!account) return res.status(404).json({ error: "Account not found." });
    account.pendingTrackerSheets = (account.pendingTrackerSheets || []).filter(item => item.fileId !== fileId);
    if (account.pendingTrackerSelectedSheetId === fileId) account.pendingTrackerSelectedSheetId = account.pendingTrackerSheets[0]?.fileId || null;
    await account.save();
    res.json({ success: true, sheets: account.pendingTrackerSheets, selectedSheetId: account.pendingTrackerSelectedSheetId });
  } catch (error) { next(error); }
});

// Pending Tracker spreadsheet data API. Records/categories are stored only in Google Sheets.
const PENDING_META_TAB = "__SEVA360_PENDING_META__";
const pendingEditRoles = ["administration", "admin", "sho", "hcm"];
function pendingSheetTabName(id) {
  return "PT_" + String(id).replace(/[^a-zA-Z0-9_]/g, "_").slice(0, 80);
}
async function pendingSheetsClient(req) {
  const saved = req.session.pendingGoogleTokens;
  if (!saved?.access_token) { const e = new Error("Connect your Google account first."); e.status = 401; throw e; }
  const oauth = pendingGoogleOAuthClient();
  oauth.setCredentials(saved);
  const access = await oauth.getAccessToken();
  if (!access?.token) { const e = new Error("Google session expired. Reconnect Google."); e.status = 401; throw e; }
  req.session.pendingGoogleTokens = { ...saved, access_token: access.token, expiry_date: oauth.credentials.expiry_date || saved.expiry_date };
  return google.sheets({ version: "v4", auth: oauth });
}
async function pendingSelectedSheet(req) {
  const account = await User.findById(req.user._id).select("pendingTrackerSheets pendingTrackerSelectedSheetId");
  const fileId = account?.pendingTrackerSelectedSheetId;
  const item = account?.pendingTrackerSheets?.find(x => x.fileId === fileId);
  if (!item) { const e = new Error("Pehle Google Spreadsheet select karein."); e.status = 400; throw e; }
  return { account, item, fileId };
}
app.get("/api/pending/google/sheet-tabs", requireAuth, async (req, res, next) => {
  try {
    const fileId = String(req.query.fileId || "");
    const account = await User.findById(req.user._id).select("pendingTrackerSheets");
    if (!account?.pendingTrackerSheets?.some(item => item.fileId === fileId)) return res.status(403).json({ error: "Spreadsheet aapke Seva360 account mein connected nahi hai." });
    const sheets = await pendingSheetsClient(req);
    const book = await sheets.spreadsheets.get({ spreadsheetId: fileId, fields: "sheets(properties(title))" });
    res.set("Cache-Control", "no-store");
    res.json({ tabs: (book.data.sheets || []).map(x => ({ title: x.properties.title })) });
  } catch (error) { next(error); }
});
app.get("/api/pending/google/import-all", requireAuth, async (req, res, next) => {
  try {
    const fileId = String(req.query.fileId || "");
    const account = await User.findById(req.user._id).select("pendingTrackerSheets");
    if (!account?.pendingTrackerSheets?.some(item => item.fileId === fileId)) return res.status(403).json({ error: "Spreadsheet aapke Seva360 account mein connected nahi hai." });
    const sheets = await pendingSheetsClient(req);
    const book = await sheets.spreadsheets.get({ spreadsheetId:fileId, fields:"sheets(properties(title))" });
    const tabs = (book.data.sheets || []).map(x => x.properties.title).filter(title => title !== PENDING_META_TAB && !title.startsWith("PT_"));
    if (tabs.length > 100) return res.status(400).json({ error:"Ek Spreadsheet mein adhiktam 100 Worksheets import kar sakte hain." });
    const modules = [];
    for (let index=0; index<tabs.length; index++) {
      const tab=tabs[index];
      const result=await sheets.spreadsheets.values.get({ spreadsheetId:fileId, range:"'" + tab.replace(/'/g,"''") + "'!A1:ZZ5001" });
      const values=result.data.values || [];
      const rawHeaders=values[0] || [];
      const headers=rawHeaders.map((value,i)=>({name:String(value || "").trim(),index:i})).filter(x=>x.name);
      if (!headers.length) continue;
      if (headers.length > 98) throw Object.assign(new Error("Worksheet " + tab + " mein 98 se adhik headers hain."),{status:400});
      const safeId="sheet_"+index+"_"+Date.now().toString(36);
      const statusHeader=headers.find(h=>/^(status|स्थिति|sthiti)$/i.test(h.name.trim()));
      const columns=headers.map((h,i)=>({id:"src_"+index+"_"+i,name:h.name.slice(0,120),type:statusHeader&&h.index===statusHeader.index?"status":"text",required:false,fixed:false}));
      const statusOptions=statusHeader?[...new Set(values.slice(1).map(row=>String((row||[])[statusHeader.index]??"").trim()).filter(Boolean))]:[];
      const records=[];
      for (let rowIndex=1; rowIndex<values.length; rowIndex++) {
        const row=values[rowIndex] || [];
        const data={}; let hasValue=false;
        headers.forEach((h,i)=>{const value=String(row[h.index] ?? "");if(columns[i].type==="status"){if(value.trim())hasValue=true;}else{data[columns[i].id]=value;if(value.trim())hasValue=true;}});
        if (!hasValue) continue;
        records.push({id:"imp_"+index+"_"+rowIndex,...(statusHeader?{status:String(row[statusHeader.index]??"").trim()}:{ }),note:"",createdAt:new Date().toISOString(),data});
      }
      if (records.length > 5000) throw Object.assign(new Error("Worksheet " + tab + " mein 5000 se adhik records hain."),{status:400});
      modules.push({id:safeId,name:tab.slice(0,120),desc:"Google Spreadsheet se imported",icon:"fa-table",color:["#3498db","#27ae60","#8e44ad","#e67e22"][index%4],columns:[{id:"sr",name:"Sr. No.",type:"auto",required:false,fixed:true},...columns],records,statusOptions,sourceSpreadsheetId:fileId,sourceWorksheet:tab});
    }
    res.set("Cache-Control","no-store");
    res.json({modules});
  } catch (error) { next(error); }
});
app.get("/api/pending/google/sheet-headers", requireAuth, async (req, res, next) => {
  try {
    const fileId = String(req.query.fileId || ""), tab = String(req.query.tab || "");
    const account = await User.findById(req.user._id).select("pendingTrackerSheets");
    if (!account?.pendingTrackerSheets?.some(item => item.fileId === fileId)) return res.status(403).json({ error: "Spreadsheet aapke Seva360 account mein connected nahi hai." });
    if (!tab || tab.length > 200) return res.status(400).json({ error: "Worksheet select karein." });
    const sheets = await pendingSheetsClient(req);
    const result = await sheets.spreadsheets.values.get({ spreadsheetId: fileId, range: "'" + tab.replace(/'/g, "''") + "'!1:1" });
    const headers = (result.data.values?.[0] || []).map(x => String(x || "").trim()).filter(Boolean);
    res.set("Cache-Control", "no-store");
    res.json({ headers });
  } catch (error) { next(error); }
});
function pendingValidateModules(modules) {
  if (!Array.isArray(modules) || modules.length > 100) throw Object.assign(new Error("Invalid category data."), { status: 400 });
  const moduleIds = new Set();
  let totalRecords = 0;
  let totalCells = 0;
  for (const m of modules) {
    if (!m || typeof m !== "object" || Array.isArray(m)) throw Object.assign(new Error("Invalid category data."), { status: 400 });
    if (typeof m.id !== "string" || !/^[a-zA-Z0-9_-]{1,100}$/.test(m.id) || moduleIds.has(m.id)) throw Object.assign(new Error("Category ID invalid or duplicate hai."), { status: 400 });
    moduleIds.add(m.id);
    if (typeof m.name !== "string" || !m.name.trim() || m.name.length > 120 || !Array.isArray(m.columns) || !Array.isArray(m.records) || m.columns.length > 100 || m.records.length > 5000) throw Object.assign(new Error("Invalid category or record data."), { status: 400 });
    totalRecords += m.records.length;
    totalCells += m.records.length * Math.max(1, m.columns.length);
    if (totalRecords > 20000 || totalCells > 500000) throw Object.assign(new Error("Pending Tracker data limit se zyada hai. Categories/records ko chhote batches mein rakhein."), { status: 413 });
    const columnIds = new Set();
    for (const c of m.columns) {
      if (!c || typeof c !== "object" || typeof c.id !== "string" || !/^[a-zA-Z0-9_-]{1,100}$/.test(c.id) || columnIds.has(c.id)) throw Object.assign(new Error("Column ID invalid or duplicate hai: " + m.name), { status: 400 });
      if (typeof c.name !== "string" || !c.name.trim() || c.name.length > 120 || !["auto","status","text","number","date","select","textarea"].includes(c.type)) throw Object.assign(new Error("Column definition invalid hai: " + m.name), { status: 400 });
      columnIds.add(c.id);
      if (c.opts !== undefined && (!Array.isArray(c.opts) || c.opts.length > 100 || c.opts.some(v => typeof v !== "string" || v.length > 120))) throw Object.assign(new Error("Dropdown options invalid hain: " + c.name), { status: 400 });
    }
    if (m.statusOptions !== undefined && (!Array.isArray(m.statusOptions) || m.statusOptions.length > 100 || m.statusOptions.some(v => typeof v !== "string" || !v.trim() || v.length > 120))) throw Object.assign(new Error("Status options invalid hain: " + m.name), { status: 400 });
    const recordIds = new Set();
    for (const r of m.records) {
      if (!r || typeof r !== "object" || Array.isArray(r) || (typeof r.id !== "string" && (typeof r.id !== "number" || !Number.isFinite(r.id)))) throw Object.assign(new Error("Record ID invalid hai: " + m.name), { status: 400 });
      const recordId = String(r.id);
      if (!recordId || recordId.length > 100 || recordIds.has(recordId)) throw Object.assign(new Error("Record ID duplicate ya invalid hai: " + m.name), { status: 400 });
      recordIds.add(recordId);
      if (r.status !== undefined && (typeof r.status !== "string" || r.status.length > 120)) throw Object.assign(new Error("Record status invalid hai."), { status: 400 });
      if (r.note !== undefined && (typeof r.note !== "string" || r.note.length > 5000)) throw Object.assign(new Error("Record note bahut lamba hai."), { status: 400 });
      if (r.data !== undefined && (!r.data || typeof r.data !== "object" || Array.isArray(r.data))) throw Object.assign(new Error("Record fields invalid hain."), { status: 400 });
      for (const key of Object.keys(r.data || {})) {
        if (!columnIds.has(key)) continue;
        const value = r.data[key];
        if (value !== null && !["string","number","boolean"].includes(typeof value)) throw Object.assign(new Error("Record field value invalid hai."), { status: 400 });
        if (String(value ?? "").length > 10000) throw Object.assign(new Error("Record field value bahut lamba hai."), { status: 400 });
      }
    }
  }
}
async function withPendingSheetLock(fileId, task) {
  const collection = mongoose.connection.collection("pending_tracker_locks");
  const owner = require("crypto").randomUUID();
  const now = new Date();
  try {
    const result = await collection.findOneAndUpdate(
      { _id: fileId, $or: [{ expiresAt: { $lte: now } }, { expiresAt: { $exists: false } }] },
      { $set: { owner, expiresAt: new Date(now.getTime() + 5 * 60 * 1000) } },
      { upsert: true, returnDocument: "after" }
    );
    const lock = result?.value || result;
    if (!lock || lock.owner !== owner) throw Object.assign(new Error("Is Google Sheet par doosra save chal raha hai. 10 second baad dobara try karein."), { status: 409 });
  } catch (error) {
    if (error.code === 11000) throw Object.assign(new Error("Is Google Sheet par doosra save chal raha hai. 10 second baad dobara try karein."), { status: 409 });
    throw error;
  }
  try { return await task(); }
  finally { await collection.deleteOne({ _id: fileId, owner }).catch(() => {}); }
}
function pendingCellRow(values) {
  return { values: values.map(value => ({ userEnteredValue: { stringValue: String(value ?? "") } })) };
}
app.get("/api/pending/google/data", requireAuth, async (req, res, next) => {
  try {
    const { fileId } = await pendingSelectedSheet(req);
    const sheets = await pendingSheetsClient(req);
    const book = await sheets.spreadsheets.get({ spreadsheetId: fileId, fields: "sheets(properties(sheetId,title))" });
    const props = (book.data.sheets || []).map(x => x.properties);
    const metaProp = props.find(x => x.title === PENDING_META_TAB);
    res.set("Cache-Control", "no-store");
    if (!metaProp) return res.json({ initialized: false, revision: 0, existingTabs: props.map(x => x.title) });
    const metaRes = await sheets.spreadsheets.values.get({ spreadsheetId: fileId, range: "'" + PENDING_META_TAB + "'!A1" });
    const rawMeta = String(metaRes.data.values?.[0]?.[0] || "").trim();
    if (!rawMeta) return res.json({ initialized:false, revision:0, metadataEmpty:true, existingTabs:props.map(x=>x.title) });
    let meta;
    try { meta = JSON.parse(rawMeta); } catch (_) { throw Object.assign(new Error("Pending Tracker metadata mein invalid JSON hai. Data safe rakha gaya hai; repair required."), { status: 409 }); }
    if (!meta || meta.version !== 1 || !Array.isArray(meta.modules) || !Number.isSafeInteger(meta.revision || 0) || (meta.revision || 0) < 0) throw Object.assign(new Error("Pending Tracker metadata format unsupported hai. Data safe rakha gaya hai."), { status: 409 });
    const modules = [];
    for (const item of meta.modules) {
      const tab = props.find(x => x.title === item.tab);
      if (!tab) throw Object.assign(new Error("Category tab missing: " + item.name), { status: 409 });
      const result = await sheets.spreadsheets.values.get({ spreadsheetId: fileId, range: "'" + item.tab.replace(/'/g, "''") + "'!A1:ZZ5001" });
      const rows = result.data.values || [];
      const records = [];
      for (const row of rows.slice(1)) {
        if (!row[0]) continue;
        const data = {};
        (item.columns || []).forEach((col, i) => { data[col.id] = row[i + 4] ?? ""; });
        records.push({ id: row[0], status: row[1] || "pending", note: row[2] || "", createdAt: row[3] || "", data });
      }
      modules.push({ ...item, records });
    }
    res.json({ initialized: true, revision: meta.revision || 0, modules });
  } catch (error) { next(error); }
});
app.post("/api/pending/google/data/initialize", requireAuth, async (req, res, next) => {
  try {
    if (!pendingEditRoles.includes(req.user.role)) return res.status(403).json({ error: "Aapke account ko Pending Tracker setup karne ki permission nahi hai." });
    const { fileId, item } = await pendingSelectedSheet(req);
    if (!item.canEdit) return res.status(403).json({ error: "Google Sheet par aapko Editor permission nahi hai." });
    const sheets = await pendingSheetsClient(req);
    const submitted = Array.isArray(req.body.modules) ? req.body.modules : [];
    const modules = submitted.length ? submitted.map(m => ({
      id: String(m.id || ""), name: String(m.name || "").slice(0,120), desc: String(m.desc || "").slice(0,500),
      icon: String(m.icon || "").slice(0,100), color: String(m.color || "").slice(0,30),
      columns: Array.isArray(m.columns) ? m.columns : [], records: Array.isArray(m.records) ? m.records : [],
      statusOptions: Array.isArray(m.statusOptions) ? m.statusOptions : ["Pending","Chal Raha Hai","Solve Ho Gaya","Band Kar Diya"],
      sourceSpreadsheetId: m.sourceSpreadsheetId || null, sourceWorksheet: m.sourceWorksheet || null
    })) : [
      { id: "mod_apradh", name: "Pending Apradh", desc: "Thane ke pending apradhik mamle", icon: "fa-exclamation-triangle", color: "#e74c3c", columns: [{id:"status",name:"Status",type:"status",required:true,fixed:true},{id:"note",name:"Note",type:"text",required:false,fixed:true}], records:[] },
      { id: "mod_morg", name: "Pending Morg", desc: "Anishchit mrityu / morg ke pending mamle", icon: "fa-skull-crossbones", color: "#607d8b", columns: [{id:"status",name:"Status",type:"status",required:true,fixed:true},{id:"note",name:"Note",type:"text",required:false,fixed:true}], records:[] },
      { id: "mod_gum", name: "Pending Gum Insaan", desc: "Lapata / gumshuda vyaktiyon ke mamle", icon: "fa-user-slash", color: "#3498db", columns: [{id:"status",name:"Status",type:"status",required:true,fixed:true},{id:"note",name:"Note",type:"text",required:false,fixed:true}], records:[] }
    ];
    pendingValidateModules(modules);
    await withPendingSheetLock(fileId, async () => {
      let book = await sheets.spreadsheets.get({ spreadsheetId:fileId, fields:"sheets(properties(sheetId,title))" });
      let props = (book.data.sheets || []).map(x => x.properties);
      const existingMetaTab = props.find(x => x.title === PENDING_META_TAB);
      if (existingMetaTab) {
        const existingMetaValue = await sheets.spreadsheets.values.get({ spreadsheetId:fileId, range:"'" + PENDING_META_TAB + "'!A1" });
        if (String(existingMetaValue.data.values?.[0]?.[0] || "").trim()) throw Object.assign(new Error("Pending Tracker metadata mein pehle se data hai. Existing data overwrite nahi kiya gaya."), { status:409 });
      }
      const initializationTabNames = new Set();
      for (const m of modules) {
        m.tab = pendingSheetTabName(m.id);
        if (initializationTabNames.has(m.tab)) throw Object.assign(new Error("Do categories same worksheet tab name generate kar rahi hain."), { status:400 });
        initializationTabNames.add(m.tab);
        const existing = props.find(x => x.title === m.tab);
        if (existing) {
          const current = await sheets.spreadsheets.values.get({ spreadsheetId:fileId, range:"'" + m.tab + "'!A1:ZZ5001" });
          if ((current.data.values || []).some(row => row.some(value => String(value || "").trim()))) throw Object.assign(new Error("Existing category tab mein data mila: " + m.tab + ". Safety ke liye initialize roka gaya; data overwrite nahi hua."), { status:409 });
        }
      }
      const requests = [];
      if (!existingMetaTab) requests.push({ addSheet:{properties:{title:PENDING_META_TAB,hidden:true}} });
      for (const m of modules) if (!props.some(x => x.title === m.tab)) requests.push({ addSheet:{properties:{title:m.tab}} });
      if (requests.length) await sheets.spreadsheets.batchUpdate({ spreadsheetId:fileId, requestBody:{requests} });
      book = await sheets.spreadsheets.get({ spreadsheetId:fileId, fields:"sheets(properties(sheetId,title))" });
      props = (book.data.sheets || []).map(x => x.properties);
      const metaSheet = props.find(x => x.title === PENDING_META_TAB);
      if (!metaSheet) throw Object.assign(new Error("Metadata tab create nahi hui."), { status:502 });
      const revision = 1;
      const meta = { version:1, revision, modules };
      const writeRequests = [{ updateCells:{ range:{sheetId:metaSheet.sheetId}, fields:"userEnteredValue" } }];
      for (const m of modules) {
        const target = props.find(x => x.title === m.tab);
        if (!target) throw Object.assign(new Error("Category tab create nahi hui: " + m.tab), { status:502 });
        const rows = [["recordId","status","note","createdAt",...m.columns.map(c=>"data:"+c.id)]];
        for (const r of m.records) rows.push([String(r.id),String(r.status || m.statusOptions?.[0] || "Pending"),String(r.note || ""),String(r.createdAt || ""),...m.columns.map(c=>String((r.data || {})[c.id] ?? ""))]);
        writeRequests.push({ updateCells:{range:{sheetId:target.sheetId},fields:"userEnteredValue"}});
        writeRequests.push({ updateCells:{start:{sheetId:target.sheetId,rowIndex:0,columnIndex:0},rows:rows.map(pendingCellRow),fields:"userEnteredValue"}});
      }
      writeRequests.push({ updateCells:{start:{sheetId:metaSheet.sheetId,rowIndex:0,columnIndex:0},rows:[pendingCellRow([JSON.stringify(meta)])],fields:"userEnteredValue"}});
      await sheets.spreadsheets.batchUpdate({ spreadsheetId:fileId, requestBody:{requests:writeRequests} });
      const verify = await sheets.spreadsheets.values.get({spreadsheetId:fileId,range:"'" + PENDING_META_TAB + "'!A1"});
      const saved = JSON.parse(String(verify.data.values?.[0]?.[0] || ""));
      if (saved.revision !== revision || saved.modules.length !== modules.length) throw Object.assign(new Error("Initialize write verify nahi hua."), {status:502});
    });
    res.json({ success:true, revision:1, verified:true });
  } catch (error) { next(error); }
});
app.put("/api/pending/google/data", requireAuth, async (req, res, next) => {
  try {
    if (!pendingEditRoles.includes(req.user.role)) return res.status(403).json({ error: "Aapke account ko edit permission nahi hai." });
    const { fileId, item } = await pendingSelectedSheet(req);
    if (!item.canEdit) return res.status(403).json({ error: "Google Sheet par aapko Editor permission nahi hai." });
    const modules = req.body.modules;
    pendingValidateModules(modules);
    if (!Number.isSafeInteger(req.body.expectedRevision) || req.body.expectedRevision < 0) return res.status(428).json({error:"Save version missing hai. Page reload karke dobara try karein."});
    const sheets = await pendingSheetsClient(req);
    const result = await withPendingSheetLock(fileId, async () => {
      let book = await sheets.spreadsheets.get({spreadsheetId:fileId,fields:"sheets(properties(sheetId,title))"});
      let props = (book.data.sheets || []).map(x=>x.properties);
      const metaProp = props.find(x=>x.title===PENDING_META_TAB);
      if (!metaProp) throw Object.assign(new Error("Sheet initialize nahi hai. Pehle Initialize karein."),{status:409});
      const metaRes = await sheets.spreadsheets.values.get({spreadsheetId:fileId,range:"'" + PENDING_META_TAB + "'!A1"});
      const rawMeta = String(metaRes.data.values?.[0]?.[0] || "");
      let oldMeta;
      try { oldMeta = rawMeta.trim() ? JSON.parse(rawMeta) : {version:1,revision:0,modules:[]}; }
      catch (_) { throw Object.assign(new Error("Metadata mein invalid data hai; overwrite nahi kiya gaya."),{status:409}); }
      if (!oldMeta || oldMeta.version!==1 || !Array.isArray(oldMeta.modules)) throw Object.assign(new Error("Metadata format unsupported hai; overwrite nahi kiya gaya."),{status:409});
      const currentRevision = Number.isSafeInteger(oldMeta.revision) && oldMeta.revision >= 0 ? oldMeta.revision : 0;
      if (req.body.expectedRevision !== currentRevision) throw Object.assign(new Error("Google Sheet doosre device/session se update ho chuki hai. Aapka data overwrite nahi hua. Page reload karke latest data dekhein."),{status:409});
      const oldById = new Map(oldMeta.modules.map(m=>[m.id,m]));
      const addRequests = [];
      const newMetaModules = modules.map(m=>{
        const old=oldById.get(m.id);
        let tab=old?.tab;
        if (tab && !props.some(p=>p.title===tab)) throw Object.assign(new Error("Category tab missing: "+m.name+". No data was written."),{status:409});
        if (!tab) {
          tab=pendingSheetTabName(m.id);
          if (!props.some(p=>p.title===tab)) addRequests.push({addSheet:{properties:{title:tab}}});
        }
        return {id:m.id,name:m.name,desc:String(m.desc||"").slice(0,500),icon:String(m.icon||"").slice(0,100),color:String(m.color||"").slice(0,30),columns:m.columns,statusOptions:Array.isArray(m.statusOptions)?m.statusOptions:["Pending","Chal Raha Hai","Solve Ho Gaya","Band Kar Diya"],sourceSpreadsheetId:m.sourceSpreadsheetId||null,sourceWorksheet:m.sourceWorksheet||null,tab};
      });
      const tabNames = new Set();
      for (const m of newMetaModules) { if (tabNames.has(m.tab)) throw Object.assign(new Error("Do categories same worksheet tab use kar rahi hain."),{status:400}); tabNames.add(m.tab); }
      if (addRequests.length) {
        await sheets.spreadsheets.batchUpdate({spreadsheetId:fileId,requestBody:{requests:addRequests}});
        book=await sheets.spreadsheets.get({spreadsheetId:fileId,fields:"sheets(properties(sheetId,title))"});
        props=(book.data.sheets||[]).map(x=>x.properties);
      }
      const nextRevision = currentRevision + 1;
      const nextMeta = {version:1,revision:nextRevision,modules:newMetaModules};
      const writeRequests = [{updateCells:{range:{sheetId:metaProp.sheetId},fields:"userEnteredValue"}}];
      for (const m of modules) {
        const meta=newMetaModules.find(x=>x.id===m.id);
        const target=props.find(x=>x.title===meta.tab);
        if (!target) throw Object.assign(new Error("Category tab missing: "+m.name),{status:409});
        const rows=[["recordId","status","note","createdAt",...m.columns.map(c=>"data:"+c.id)]];
        for (const record of m.records) rows.push([String(record.id),String(record.status||"pending"),String(record.note||""),String(record.createdAt||""),...m.columns.map(c=>String((record.data||{})[c.id]??""))]);
        writeRequests.push({updateCells:{range:{sheetId:target.sheetId},fields:"userEnteredValue"}});
        writeRequests.push({updateCells:{start:{sheetId:target.sheetId,rowIndex:0,columnIndex:0},rows:rows.map(pendingCellRow),fields:"userEnteredValue"}});
      }
      writeRequests.push({updateCells:{start:{sheetId:metaProp.sheetId,rowIndex:0,columnIndex:0},rows:[pendingCellRow([JSON.stringify(nextMeta)])],fields:"userEnteredValue"}});
      await sheets.spreadsheets.batchUpdate({spreadsheetId:fileId,requestBody:{requests:writeRequests}});
      const verify = await sheets.spreadsheets.values.get({spreadsheetId:fileId,range:"'" + PENDING_META_TAB + "'!A1"});
      let verifyMeta;
      try { verifyMeta=JSON.parse(String(verify.data.values?.[0]?.[0]||"")); } catch (_) {}
      if (!verifyMeta || verifyMeta.revision!==nextRevision || verifyMeta.modules.length!==newMetaModules.length || newMetaModules.some(m=>!verifyMeta.modules.some(v=>v.id===m.id&&v.tab===m.tab))) throw Object.assign(new Error("Google Sheets metadata write verify nahi hua. Save status uncertain hai; latest data reload karein."),{status:502});
      if (newMetaModules.length) {
        const ranges = newMetaModules.map(m => "'" + m.tab.replace(/'/g,"''") + "'!A1:A" + (m.records.length + 1));
        const rowsReadback = await sheets.spreadsheets.values.batchGet({spreadsheetId:fileId,ranges});
        const returned = rowsReadback.data.valueRanges || [];
        if (returned.length !== newMetaModules.length) throw Object.assign(new Error("Google Sheets record verification incomplete hai. Latest data reload karein."),{status:502});
        for (let i=0;i<newMetaModules.length;i++) {
          const expected = modules[i];
          const actualRows = returned[i].values || [];
          if (actualRows.length !== expected.records.length + 1 || actualRows[0]?.[0] !== "recordId" || expected.records.some((record,index) => String(actualRows[index+1]?.[0] || "") !== String(record.id))) {
            throw Object.assign(new Error("Category records verify nahi hue: " + expected.name + ". Latest data reload karein."),{status:502});
          }
        }
      }
      return {revision:nextRevision,categoryCount:verifyMeta.modules.length};
    });
    res.json({success:true,savedAt:new Date().toISOString(),verified:true,revision:result.revision,categoryCount:result.categoryCount});
  } catch (error) { next(error); }
});
app.get("/api/pending/google/status", requireAuth, (req, res) => {
  res.json({ connected: Boolean(req.session.pendingGoogleTokens?.access_token), scope: req.session.pendingGoogleTokens?.scope || null });
});
app.post("/api/pending/google/disconnect", requireAuth, (req, res, next) => {
  const tokens = req.session.pendingGoogleTokens;
  delete req.session.pendingGoogleTokens;
  req.session.save((error) => {
    if (error) return next(error);
    if (tokens?.access_token && process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && process.env.GOOGLE_REDIRECT_URI) {
      try {
        const client = pendingGoogleOAuthClient();
        client.revokeToken(tokens.refresh_token || tokens.access_token).catch(() => {});
      } catch (_) {}
    }
    res.json({ success: true, connected: false });
  });
});

// Account deletion: users may delete only their own account; supervisors may delete accounts in their hierarchy.
app.post("/api/account/delete-self", requireAuth, async (req, res, next) => {
  try {
    const password = String(req.body.password || "");
    const account = await User.findById(req.user._id).select("+passwordHash");
    if (!account || !await bcrypt.compare(password, account.passwordHash)) {
      return res.status(403).json({ error: "Password is incorrect. Account was not deleted." });
    }
    await User.deleteOne({ _id: account._id });
    req.session.destroy(() => {});
    res.clearCookie("seva360.sid", { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" });
    res.json({ success: true, message: "Account deleted. You may register again." });
  } catch (error) { next(error); }
});

app.delete("/api/accounts/:id", requireAuth, requireRole("administration", "admin", "sho"), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: "Invalid account id." });
    const target = await User.findById(req.params.id);
    if (!target) return res.status(404).json({ error: "Account not found." });
    const permitted = req.user.role === "administration"
      ? target.role === "admin" && target.state === req.user.state
      : req.user.role === "admin"
        ? target.role === "sho" && target.state === req.user.state && target.district === req.user.district && (!target.adminId || String(target.adminId) === String(req.user._id))
        : ["user", "hcm", "reader"].includes(target.role) && target.state === req.user.state && target.district === req.user.district && target.policeStation === req.user.policeStation && (!target.shoId || String(target.shoId) === String(req.user._id));
    if (!permitted) return res.status(403).json({ error: "You cannot delete an account outside your hierarchy." });
    await User.deleteOne({ _id: target._id });
    res.json({ success: true, message: "Account deleted." });
  } catch (error) { next(error); }
});

app.get("/change-password.html", requireAuth, sendPage("change-password.html"));
app.post("/api/account/change-password", requireAuth, async (req, res, next) => {
  try {
    const password = String(req.body.password || "");
    if (password.length < 8 || password.length > 200) return res.status(400).json({ error: "Password कम से कम 8 और अधिकतम 200 अक्षर का होना चाहिए।" });
    await User.updateOne({ _id: req.user._id }, { $set: { passwordHash: await bcrypt.hash(password, 12), mustChangePassword: false } });
    res.json({ success: true });
  } catch (error) { next(error); }
});

function accountScope(actor) {
  if (actor.role === "administration") return { role: "admin", state: actor.state };
  if (actor.role === "admin") return { role: "sho", adminId: actor._id };
  return { role: { $in: ["user", "hcm", "reader"] }, shoId: actor._id };
}
app.get("/api/admin/account-search", requireAuth, requireRole("administration", "admin", "sho"), async (req, res, next) => {
  try {
    const q = String(req.query.q || "").trim().slice(0, 80);
    if (q.length < 2) return res.status(400).json({ error: "कम से कम 2 अक्षर लिखें।" });
    const users = await User.find({ ...accountScope(req.user), $or: [{ username: q }, { fullName: { $regex: q, $options: "i" } }, { phone: q }] }).select("_id username fullName role phone isActive").limit(20).lean();
    res.json(users);
  } catch (error) { next(error); }
});
app.post("/api/admin/accounts/:id/reset-password", requireAuth, requireRole("administration", "admin", "sho"), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: "Invalid account id." });
    const target = await User.findOne({ _id: req.params.id, ...accountScope(req.user) });
    if (!target) return res.status(404).json({ error: "Account not found in your hierarchy." });
    const crypto = require("crypto");
    const temporaryPassword = crypto.randomBytes(9).toString("base64url");
    target.passwordHash = await bcrypt.hash(temporaryPassword, 12);
    target.mustChangePassword = true;
    await target.save();
    res.json({ success: true, username: target.username, temporaryPassword, message: "यह अस्थायी Password केवल एक बार दिखेगा।" });
  } catch (error) { next(error); }
});
app.post("/logout", requireAuth, (req, res) => {
  req.session.destroy((error) => {
    if (error) return res.status(500).json({ error: "Could not log out." });
    res.clearCookie("seva360.sid", { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" });
    res.status(200).json({ ok: true });
  });
});

app.get("/api/me", requireAuth, (req, res) => {
  res.json({
    id: req.user._id,
    username: req.user.username,
    role: req.user.role,
    fullName: req.user.fullName,
    phone: req.user.phone,
    state: req.user.state,
    district: req.user.district,
    policeStation: req.user.policeStation,
    approvalStatus: req.user.approvalStatus
  });
});



 // Role-based profiles, SHO thought and each member's self-reported expertise.
app.get("/api/profile", requireAuth, async (req, res, next) => {
  try {
    const fields = "_id username role fullName phone state district policeStation profileThought profileThoughtUpdatedAt expertise adminId shoId";
    const me = await User.findById(req.user._id).select(fields).lean();
    if (!me) return res.status(404).json({ error: "Profile not found." });
    let sho = me.role === "sho" ? me : null;
    if (["user", "hcm", "reader"].includes(me.role) && me.shoId) {
      sho = await User.findOne({ _id: me.shoId, role: "sho", isActive: true, approvalStatus: "approved" }).select(fields).lean();
    }
    const publicProfile = person => person ? {
      fullName: person.fullName || "", username: person.username || "", role: person.role,
      phone: person.phone || "", state: person.state || "", district: person.district || "",
      policeStation: person.policeStation || "", expertise: person.expertise || ""
    } : null;
    res.json({
      viewerRole: me.role, me: publicProfile(me), sho: publicProfile(sho),
      shoThought: sho ? sho.profileThought || "" : "",
      shoThoughtUpdatedAt: sho ? sho.profileThoughtUpdatedAt || null : null,
      canWriteThought: me.role === "sho"
    });
  } catch (error) { next(error); }
});

app.put("/api/profile/expertise", requireAuth, async (req, res, next) => {
  try {
    const expertise = String(req.body.expertise || "").trim();
    if (expertise.length > 1200) return res.status(400).json({ error: "कार्य-कुशलता अधिकतम 1200 अक्षरों की हो सकती है।" });
    await User.updateOne({ _id: req.user._id }, { $set: { expertise } });
    res.json({ success: true, message: "आपकी कार्य-कुशलता सेव हो गई है।" });
  } catch (error) { next(error); }
});

app.put("/api/profile/thought", requireAuth, requireRole("sho"), async (req, res, next) => {
  try {
    const thought = String(req.body.thought || "").trim();
    if (thought.length > 2000) return res.status(400).json({ error: "विचार अधिकतम 2000 अक्षरों का हो सकता है।" });
    await User.updateOne({ _id: req.user._id, role: "sho" }, { $set: { profileThought: thought, profileThoughtUpdatedAt: thought ? new Date() : null } });
    res.json({ success: true, message: "आपका विचार सभी संबंधित सदस्यों के लिए प्रकाशित हो गया है।" });
  } catch (error) { next(error); }
});

const registrationLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 10, standardHeaders: "draft-7", legacyHeaders: false });
app.post("/register", registrationLimiter, async (req, res, next) => {
  try {
    const username = String(req.body.username || "").trim();
    const password = String(req.body.password || "");
    const fullName = String(req.body.fullName || "").trim();
    const phone = String(req.body.phone || "").replace(/\D/g, "");
    const role = String(req.body.role || "");
    const state = String(req.body.state || "").trim();
    const district = String(req.body.district || "").trim();
    const policeStation = String(req.body.policeStation || "").trim();
    if (!/^[a-zA-Z0-9._-]{3,50}$/.test(username) || password.length < 8 || password.length > 200) return res.status(400).json({ error: "Valid username and password (8+ characters) are required." });
    if (!["admin", "sho", "user", "hcm", "reader"].includes(role)) return res.status(400).json({ error: "Invalid registration role." });
    if (!state || !district || (role !== "admin" && (!policeStation || policeStation.length > 120))) return res.status(400).json({ error: "State और District अनिवार्य हैं। Police Station केवल Admin के लिए आवश्यक नहीं है।" });
    if (fullName.length > 100) return res.status(400).json({ error: "Name is too long." });
    if (!/^[6-9][0-9]{9}$/.test(phone)) return res.status(400).json({ error: "कृपया 10 अंकों का वैध भारतीय मोबाइल नंबर दर्ज करें।" });
    const existing = await User.findOne({ username });
    if (existing) return res.status(409).json({ error: "Username already exists." });
    const user = await User.create({ username, passwordHash: await bcrypt.hash(password, 12), fullName, phone, role, state, district, policeStation, approvalStatus: "pending", isActive: false, allowedForMap: false });
    res.status(201).json({ success: true, message: "Registration submitted. Your account will be available after approval.", id: user._id });
  } catch (error) { next(error); }
});

app.get("/api/approvals/pending", requireAuth, requireRole("administration", "admin", "sho"), async (req, res, next) => {
  try {
    const scope = req.user.role === "administration"
      ? { role: "admin", state: req.user.state }
      : req.user.role === "admin"
        ? { role: "sho", state: req.user.state, district: req.user.district }
        : { role: { $in: ["user", "hcm", "reader"] }, state: req.user.state, district: req.user.district, policeStation: req.user.policeStation };
    const pending = await User.find({ ...scope, approvalStatus: "pending" }).select("username fullName role phone state district policeStation createdAt").lean();
    res.json(pending.map(account => ({ ...account, approverRole: req.user.role })));
  } catch (error) { next(error); }
});

app.post("/api/approvals/:id/decision", requireAuth, requireRole("administration", "admin", "sho"), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: "Invalid account id." });
    const target = await User.findById(req.params.id);
    if (!target || target.approvalStatus !== "pending") return res.status(404).json({ error: "Pending registration not found." });
    const permitted = req.user.role === "administration"
      ? target.role === "admin" && target.state === req.user.state
      : req.user.role === "admin"
        ? target.role === "sho" && target.state === req.user.state && target.district === req.user.district
        : ["user", "hcm", "reader"].includes(target.role) && target.state === req.user.state && target.district === req.user.district && target.policeStation === req.user.policeStation;
    if (!permitted) return res.status(403).json({ error: "This registration is outside your approval jurisdiction." });
    const decision = String(req.body.decision || "");
    if (!["approve", "reject"].includes(decision)) return res.status(400).json({ error: "Invalid decision." });
    const fullName = String(req.body.fullName ?? target.fullName ?? "").trim();
    const phone = String(req.body.phone ?? target.phone ?? "").replace(/\D/g, "");
    const state = String(req.body.state ?? target.state ?? "").trim();
    const district = String(req.body.district ?? target.district ?? "").trim();
    const policeStation = target.role === "admin" ? "" : String(req.body.policeStation ?? target.policeStation ?? "").trim();
    if (!fullName || fullName.length > 100) return res.status(400).json({ error: "पूरा नाम सही दर्ज करें।" });
    if (!/^[6-9][0-9]{9}$/.test(phone)) return res.status(400).json({ error: "10 अंकों का वैध मोबाइल नंबर दर्ज करें।" });
    if (!state || state.length > 100 || !district || district.length > 100 || (target.role !== "admin" && (!policeStation || policeStation.length > 120))) return res.status(400).json({ error: "State और District अनिवार्य हैं। Police Station केवल Admin के लिए आवश्यक नहीं है।" });
    // Lower-level approvers cannot move an account outside their own jurisdiction.
    if (req.user.role === "admin" && (state !== req.user.state || district !== req.user.district)) return res.status(403).json({ error: "Admin केवल अपने State और District में जानकारी बदल सकता है।" });
    if (req.user.role === "sho" && (state !== req.user.state || district !== req.user.district || policeStation !== req.user.policeStation)) return res.status(403).json({ error: "SHO केवल अपने Police Station के अंतर्गत जानकारी Approve कर सकता है।" });
    target.fullName = fullName;
    target.phone = phone;
    target.state = state;
    target.district = district;
    target.policeStation = policeStation;
    target.approvalStatus = decision === "approve" ? "approved" : "rejected";
    target.isActive = decision === "approve";
    target.approvedBy = req.user._id;
    target.rejectedReason = decision === "reject" ? String(req.body.reason || "Rejected by approving officer").slice(0, 300) : "";
    if (req.user.role === "administration") target.adminId = req.user._id;
    if (req.user.role === "admin") target.adminId = req.user._id;
    if (req.user.role === "sho") { target.shoId = req.user._id; target.adminId = req.user.adminId || null; }
    await target.save();
    res.json({ success: true, approvalStatus: target.approvalStatus });
  } catch (error) { next(error); }
});

// Sarvam online TTS. The API key stays on the server and is never sent to the browser.
const ttsLimiter = rateLimit({ windowMs: 60 * 1000, limit: 8, standardHeaders: "draft-7", legacyHeaders: false });
app.post("/api/tts/sarvam", requireAuth, requireRole("sho"), ttsLimiter, async (req, res) => {
  try {
    const apiKey = process.env.SARVAM_API_KEY;
    if (!apiKey) return res.status(503).json({ error: "Online TTS अभी configure नहीं है। Render में SARVAM_API_KEY जोड़ें।" });
    const text = String(req.body.text || "").trim();
    const language = String(req.body.language_code || "hi-IN");
    const speaker = String(req.body.speaker || "shubh");
    const pace = Number(req.body.pace ?? 1);
    const pitch = Number(req.body.pitch ?? 0);
    const allowedLanguages = ["hi-IN","en-IN","bn-IN","gu-IN","kn-IN","ml-IN","mr-IN","od-IN","pa-IN","ta-IN","te-IN"];
    if (!text || text.length > 3500) return res.status(400).json({ error: "टेक्स्ट 1 से 3500 अक्षरों के बीच होना चाहिए।" });
    if (!allowedLanguages.includes(language)) return res.status(400).json({ error: "यह भाषा समर्थित नहीं है।" });
    if (!Number.isFinite(pace) || pace < 0.5 || pace > 2 || !Number.isFinite(pitch) || pitch < -0.5 || pitch > 0.5) return res.status(400).json({ error: "आवाज़ की सेटिंग मान्य सीमा में नहीं है।" });
    const upstream = await fetch("https://api.sarvam.ai/text-to-speech/stream", {
      method: "POST",
      headers: { "api-subscription-key": apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({ text, language_code: language, model: "bulbul:v4-flash", speaker, pace, pitch, output_audio_codec: "mp3" }),
      signal: AbortSignal.timeout(60000)
    });
    if (!upstream.ok) {
      const detail = (await upstream.text()).slice(0, 1000);
      console.error("Sarvam TTS error:", upstream.status, detail);
      return res.status(502).json({ error: "Online voice generation नहीं हो सकी। Voice/setting जाँचें या बाद में प्रयास करें।" });
    }
    res.status(200);
    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Content-Disposition", 'attachment; filename="seva360-tts.mp3"');
    res.setHeader("Cache-Control", "no-store");
    if (!upstream.body) return res.status(502).end();
    const { Readable } = require("stream");
    Readable.fromWeb(upstream.body).pipe(res);
  } catch (error) {
    console.error("Sarvam TTS request failed:", error.message);
    if (!res.headersSent) res.status(502).json({ error: "TTS सेवा से संपर्क नहीं हो पाया।" });
  }
});

// Serve HTML only after server-side authentication and role checks.
app.get("/sho.html", requireAuth, requireRole("sho"), sendPage("sho.html"));
app.get("/sho-users.html", requireAuth, requireRole("sho"), sendPage("sho-users.html"));
app.get("/sho_man_das.html", requireAuth, requireRole("sho"), sendPage("sho_man_das.html"));
app.get("/advance.html", requireAuth, requireRole("sho"), sendPage("advance.html"));
app.get("/text-to-speech.html", requireAuth, requireRole("sho"), sendPage("text-to-speech.html"));
app.get("/admin.html", requireAuth, requireRole("admin"), sendPage("admin.html"));
app.get("/approvals.html", requireAuth, requireRole("administration", "admin", "sho"), sendPage("approvals.html"));
app.get("/account.html", requireAuth, sendPage("account.html"));
app.get("/administration.html", requireAuth, requireRole("administration"), sendPage("administration.html"));
app.get("/user.html", requireAuth, requireRole("user", "reader"), sendPage("user.html"));
app.get("/user_man_das.html", requireAuth, requireRole("user"), sendPage("user_man_das.html"));
app.get("/hcm.html", requireAuth, requireRole("hcm"), sendPage("hcm.html"));
app.get("/hcm_man_das.html", requireAuth, requireRole("hcm"), sendPage("hcm_man_das.html"));

const sharedPageRoles = ["sho", "admin", "hcm", "user", "reader", "administration"];
app.get("/Contact.html", requireAuth, requireRole(...sharedPageRoles), sendPage("Contact.html"));
app.get("/contact.html", requireAuth, requireRole(...sharedPageRoles), sendPage("Contact.html"));
app.get("/Duty_chart.html", requireAuth, requireRole("sho", "admin", "hcm"), sendPage("Duty_chart.html"));
app.get("/pending.html", requireAuth, requireRole(...sharedPageRoles), sendPage("pending.html"));
app.get("/permission.html", requireAuth, requireRole("sho", "admin"), sendPage("permission.html"));
app.get("/Deployment.html", requireAuth, requireRole("sho", "admin"), sendPage("Deployment.html"));
app.get("/deployment.html", requireAuth, requireRole("sho", "admin"), sendPage("Deployment.html"));
app.get("/Profile.html", requireAuth, requireRole(...sharedPageRoles), sendPage("Profile.html"));
app.get("/profile.html", requireAuth, requireRole(...sharedPageRoles), sendPage("Profile.html"));
app.get("/search.html", requireAuth, requireRole("sho", "admin"), sendPage("search.html"));
app.get("/latter_generat.html", requireAuth, requireRole("sho", "admin", "hcm", "user", "reader"), sendPage("latter_generat.html"));
app.get("/investigation_generator.html", requireAuth, requireRole("sho", "admin", "hcm", "user", "reader"), sendPage("investigation_generator.html"));
app.get("/leave.html", requireAuth, requireRole("sho", "admin", "hcm", "user", "reader"), sendPage("sho_Leave.html"));
app.get("/sho_Leave.html", requireAuth, requireRole("sho"), sendPage("sho_Leave.html"));
app.get("/user_Leave.html", requireAuth, requireRole("user", "reader"), sendPage("sho_Leave.html"));
app.get("/hcm_Leave.html", requireAuth, requireRole("hcm"), sendPage("sho_Leave.html"));
app.get("/sho_Hcm_Alert&Msg.html", requireAuth, requireRole("sho", "hcm"), sendPage("sho_Hcm_Alert&Msg.html"));

// User profile and location APIs.
app.get("/user/profile", requireAuth, requireRole("user"), (req, res) => {
  res.json({ fullName: req.user.fullName, phone: req.user.phone });
});

app.post("/user/update-location", requireAuth, requireRole("user", "reader", "hcm", "sho", "admin", "administration"), async (req, res, next) => {
  try {
    if (!req.user.allowedForMap) {
      return res.status(403).json({ error: "Location sharing has not been enabled for this account." });
    }

    const lat = Number(req.body.lat);
    const lng = Number(req.body.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return res.status(400).json({ error: "Invalid coordinates." });
    }

    await User.updateOne(
      { _id: req.user._id, isActive: true, allowedForMap: true },
      { $set: { location: { lat, lng, place: String(req.body.place || "Live Location").slice(0, 120), updatedAt: new Date() } } }
    );
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

app.get("/api/sho-users", requireAuth, requireRole("sho"), async (req, res, next) => {
  try {
    const users = await User.find({
      role: "user",
      isActive: true,
      allowedForMap: true,
      "location.lat": { $exists: true },
      "location.lng": { $exists: true }
    }).select("username fullName phone location");
    res.json(users);
  } catch (error) {
    next(error);
  }
});


// Role-scoped location directory. Coordinates are returned only for accounts that opted in.
app.get("/api/location/admins", requireAuth, requireRole("administration"), async (req, res, next) => {
  try {
    const admins = await User.find({ role: "admin", isActive: true, allowedForMap: true, "location.lat": { $exists: true }, "location.lng": { $exists: true } })
      .select("username fullName location").lean();
    res.json(admins);
  } catch (error) { next(error); }
});
app.get("/api/location/admin/:id/users", requireAuth, requireRole("administration", "admin"), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: "Invalid admin id." });
    if (req.user.role === "admin" && req.user._id.toString() !== req.params.id) return res.status(403).json({ error: "Not allowed." });
    const admin = await User.findOne({ _id: req.params.id, role: "admin", isActive: true }).select("_id");
    if (!admin) return res.status(404).json({ error: "Admin not found." });
    const users = await User.find({ adminId: admin._id, isActive: true, allowedForMap: true, "location.lat": { $exists: true }, "location.lng": { $exists: true } })
      .select("username fullName role location").lean();
    res.json(users);
  } catch (error) { next(error); }
});

// Hierarchy-scoped account recovery routes are defined above.
app.post("/admin/users", requireAuth, requireRole("admin", "administration", "sho"), async (req, res, next) => {
  try {
    const username = String(req.body.username || "").trim();
    const password = String(req.body.password || "");
    const role = String(req.body.role || "");
    const fullName = String(req.body.fullName || "").trim();
    const phone = String(req.body.phone || "").trim();
    const allowedRoles = req.user.role === "administration"
      ? ["admin", "sho", "reader", "hcm", "user"]
      : req.user.role === "sho"
        ? ["reader", "hcm", "user"]
        : ["sho", "reader", "hcm", "user"];

    if (!/^[a-zA-Z0-9._-]{3,50}$/.test(username)) return res.status(400).json({ error: "Username must be 3-50 valid characters." });
    if (password.length < 8 || password.length > 200) return res.status(400).json({ error: "Password must be 8 to 200 characters." });
    if (!allowedRoles.includes(role)) return res.status(403).json({ error: "This role cannot be created by your account." });
    if (fullName.length > 100 || phone.length > 20) return res.status(400).json({ error: "Name or phone is too long." });

    const user = await User.create({
      username, passwordHash: await bcrypt.hash(password, 12), role, fullName, phone,
      adminId: req.user.role === "admin" ? req.user._id : req.user.role === "sho" ? req.user.adminId : null,
      shoId: req.user.role === "sho" ? req.user._id : null,
      isActive: true, allowedForMap: false
    });
    res.status(201).json({ id: user._id, username: user.username, role: user.role, fullName: user.fullName, phone: user.phone, isActive: user.isActive, allowedForMap: user.allowedForMap });
  } catch (error) {
    if (error && error.code === 11000) return res.status(409).json({ error: "That username already exists." });
    next(error);
  }
});

app.get("/admin/users", requireAuth, requireRole("admin", "administration", "sho"), async (req, res, next) => {
  try {
    const filter = req.user.role === "administration" ? {} : req.user.role === "sho" ? { shoId: req.user._id } : { adminId: req.user._id };
    const users = await User.find(filter).select("username role fullName phone isActive allowedForMap adminId createdAt");
    res.json(users);
  } catch (error) {
    next(error);
  }
});

app.post("/admin/toggle-user", requireAuth, requireRole("admin", "administration", "sho"), async (req, res, next) => {
  try {
    const { userId } = req.body;
    if (!mongoose.isValidObjectId(userId)) {
      return res.status(400).json({ error: "Invalid user ID." });
    }
    const target = await User.findById(userId);
    if (req.user.role === "admin" && (!target || !target.adminId || !target.adminId.equals(req.user._id))) return res.status(403).json({ error: "You can manage only accounts assigned to you." });
    if (req.user.role === "sho" && (!target || !target.shoId || !target.shoId.equals(req.user._id) || !["user", "hcm", "reader"].includes(target.role))) return res.status(403).json({ error: "SHO can manage only their User, HCM and Reader accounts." });
    if (!target) return res.status(404).json({ error: "User not found." });
    if (target._id.equals(req.user._id)) {
      return res.status(400).json({ error: "You cannot deactivate your own account." });
    }
    target.isActive = !target.isActive;
    await target.save();
    res.json({ ok: true, isActive: target.isActive });
  } catch (error) {
    next(error);
  }
});


/* Contact directory APIs. All writes require an authenticated account. */
function cleanContactInput(body) {
  const value = {
    state: String(body.state || "").trim(),
    district: String(body.district || "").trim(),
    policeStation: String(body.policeStation || "").trim(),
    name: String(body.name || "").trim(),
    designation: String(body.designation || "").trim(),
    batchNumber: String(body.batchNumber || "").trim(),
    mobile: String(body.mobile || "").replace(/\D/g, "")
  };
  if (!value.state || !value.district || !value.policeStation || !value.name ||
      !value.designation || !/^[0-9]{10}$/.test(value.mobile)) {
    const error = new Error("Please provide valid required contact fields.");
    error.status = 400;
    throw error;
  }
  if (value.state.length > 80 || value.district.length > 80 ||
      value.policeStation.length > 120 || value.name.length > 120 ||
      value.designation.length > 100 || value.batchNumber.length > 40) {
    const error = new Error("One or more contact fields are too long.");
    error.status = 400;
    throw error;
  }
  return value;
}

app.get("/api/contacts", requireAuth, async (req, res, next) => {
  try {
    const filter = {};
    for (const key of ["state", "district", "policeStation"]) {
      if (req.query[key]) filter[key] = String(req.query[key]).slice(0, 120);
    }
    // Account directory is derived from User records so transfers, approvals and
    // account deletion are reflected automatically without a second contact record.
    const accounts = await User.find({}).select("username fullName role phone state district policeStation approvalStatus isActive").sort({ role: 1, fullName: 1 }).lean();
    const accountContacts = accounts.filter(person =>
      (!filter.state || person.state === filter.state) &&
      (!filter.district || person.district === filter.district) &&
      (!filter.policeStation || person.policeStation === filter.policeStation)
    ).map(person => ({
      _id: "account-" + String(person._id),
      source: "account",
      accountId: String(person._id),
      name: person.fullName || person.username,
      designation: ({ administration: "Administration", admin: "Admin", sho: "SHO", hcm: "HCM", reader: "Reader", user: "User" })[person.role] || person.role,
      role: person.role,
      batchNumber: "",
      mobile: person.phone || "",
      state: person.state || "",
      district: person.district || "",
      policeStation: person.policeStation || "",
      status: person.approvalStatus || (person.isActive ? "approved" : "pending"),
      isActive: Boolean(person.isActive)
    }));
    const extras = await Contact.find(filter)
      .populate("addedBy", "username fullName role")
      .populate("approvedBy", "username fullName role")
      .sort({ name: 1 }).lean();
    res.json([...accountContacts, ...extras.map(contact => ({ ...contact, source: "additional", role: "additional" }))]);
  } catch (error) { next(error); }
});
app.post("/api/contacts/request", requireAuth, async (req, res, next) => {
  try {
    const data = cleanContactInput(req.body);
    const requiresApproval = req.user.role === "user";
    const contact = await Contact.create({
      ...data,
      status: requiresApproval ? "pending" : "approved",
      approvedAt: requiresApproval ? null : new Date(),
      approvedBy: null,
      addedBy: req.user._id,
      updatedBy: req.user._id
    });
    res.status(201).json({ success: true, contact });
  } catch (error) { next(error); }
});

app.get("/api/admin/contact-requests", requireAuth, async (req, res, next) => {
  try {
    const pending = await Contact.find({ status: "pending" })
      .populate("addedBy", "username fullName role")
      .sort({ createdAt: 1 }).lean();
    res.json(pending);
  } catch (error) { next(error); }
});

app.post("/api/admin/contact-approve/:id", requireAuth, requireRole("hcm", "reader", "sho"), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, error: "Invalid contact id." });
    const existing = await Contact.findById(req.params.id);
    if (!existing) return res.status(404).json({ success: false, error: "Contact not found." });
    if (existing.status === "approved") return res.status(409).json({ success: false, error: "यह Contact पहले से Approved है।" });
    const sameStation = existing.state === req.user.state &&
      existing.district === req.user.district &&
      existing.policeStation === req.user.policeStation;
    if (!sameStation) return res.status(403).json({ success: false, error: "आप केवल अपने Police Station के Contact Approve कर सकते हैं।" });
    const contact = await Contact.findByIdAndUpdate(
      req.params.id,
      { $set: { status: "approved", approvedBy: req.user._id, approvedAt: new Date(), updatedBy: req.user._id } },
      { new: true, runValidators: true }
    );
    res.json({ success: true, contact });
  } catch (error) { next(error); }
});

app.put("/api/admin/contact-edit/:id", requireAuth, requireRole("admin"), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, error: "Invalid contact id." });
    const data = cleanContactInput(req.body);
    const contact = await Contact.findByIdAndUpdate(
      req.params.id, { $set: { ...data, updatedBy: req.user._id } },
      { new: true, runValidators: true }
    );
    if (!contact) return res.status(404).json({ success: false, error: "Contact not found." });
    res.json({ success: true, contact });
  } catch (error) { next(error); }
});

app.delete("/api/admin/contact-delete/:id", requireAuth, requireRole("admin"), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, error: "Invalid contact id." });
    const contact = await Contact.findByIdAndDelete(req.params.id);
    if (!contact) return res.status(404).json({ success: false, error: "Contact not found." });
    res.json({ success: true });
  } catch (error) { next(error); }
});

// Offline sync: clients may upload queued contact requests only. Approval remains
// an online HCM/Reader/SHO action for the same police station; edit/delete remain admin actions.
app.post("/api/contacts/sync", requireAuth, async (req, res, next) => {
  try {
    const changes = Array.isArray(req.body.changes) ? req.body.changes : [];
    if (changes.length > 50) return res.status(400).json({ success: false, error: "Maximum 50 changes per sync." });
    const results = [];
    for (const change of changes) {
      if (!change || change.operation !== "request" || !change.payload) {
        results.push({ queueId: change && change.queueId, success: false, error: "Unsupported offline operation." });
        continue;
      }
      try {
        const data = cleanContactInput(change.payload);
        const clientRequestId = String(change.recordId || `contact-queue-${change.queueId}`).slice(0, 100);
        let contact = await Contact.findOne({ clientRequestId });
        if (!contact) {
          contact = await Contact.create({
            ...data,
            clientRequestId,
            status: req.user.role === "user" ? "pending" : "approved",
            approvedAt: req.user.role === "user" ? null : new Date(),
            approvedBy: null,
            addedBy: req.user._id,
            updatedBy: req.user._id
          });
        }
        results.push({ queueId: change.queueId, success: true, contact });
      } catch (error) {
        results.push({ queueId: change.queueId, success: false, error: error.message });
      }
    }
    const contacts = await Contact.find({})
      .populate("addedBy", "username fullName role")
      .populate("approvedBy", "username fullName role")
      .sort({ name: 1 }).lean();
    res.json({ success: true, results, contacts, syncedAt: new Date().toISOString() });
  } catch (error) { next(error); }
});


// One-time Administration bootstrap. Set ADMINISTRATION_SETUP_TOKEN in Render,
 // open this route, create the account, then remove the token immediately.
app.get("/setup/administration", async (req, res, next) => {
  try {
    if (!process.env.ADMINISTRATION_SETUP_TOKEN) return res.status(404).send("Setup is disabled.");
    if (await User.exists({ role: "administration" })) return res.status(410).send("Administration already exists.");
    res.type("html").send('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Seva360 Administration Setup</title><form method="post" action="/setup/administration" style="font-family:Arial;max-width:380px;margin:40px auto;padding:16px"><h2>Create Administration account</h2><label>Setup token</label><input name="token" type="password" required><p><label>Username</label><input name="username" required minlength="3" maxlength="50"></p><p><label>Full name</label><input name="fullName" maxlength="100"></p><p><label>Password (8+ characters)</label><input name="password" type="password" minlength="8" required></p><button>Create account</button></form>');
  } catch (error) { next(error); }
});
app.post("/setup/administration", async (req, res, next) => {
  try {
    const expected = process.env.ADMINISTRATION_SETUP_TOKEN || "";
    const supplied = String(req.body.token || "");
    const crypto = require("crypto"), a = Buffer.from(expected), b = Buffer.from(supplied);
    if (expected.length < 32 || a.length !== b.length || !crypto.timingSafeEqual(a, b)) return res.status(403).send("Invalid setup token.");
    if (await User.exists({ role: "administration" })) return res.status(410).send("Administration already exists.");
    const username = String(req.body.username || "").trim(), password = String(req.body.password || "");
    if (!/^[a-zA-Z0-9._-]{3,50}$/.test(username) || password.length < 8 || password.length > 200) return res.status(400).send("Invalid username or password.");
    await User.create({ username, passwordHash: await bcrypt.hash(password, 12), role: "administration", fullName: String(req.body.fullName || "").trim().slice(0,100), isActive: true, allowedForMap: false });
    res.status(201).send("Administration account created. Remove ADMINISTRATION_SETUP_TOKEN from Render Environment immediately.");
  } catch (error) {
    if (error && error.code === 11000) return res.status(409).send("Username already exists.");
    next(error);
  }
});

// One-time first-admin setup. Remove ADMIN_SETUP_TOKEN from Render after use.
app.get("/setup/first-admin", async (req, res, next) => {
  try {
    if (!process.env.ADMIN_SETUP_TOKEN) {
      return res.status(404).send("Setup is disabled.");
    }
    const adminExists = await User.exists({ role: "admin" });
    if (adminExists) return res.status(410).send("An administrator already exists. Setup is closed.");
    res.type("html").send(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Seva360 first admin setup</title><body style="font-family:Arial;max-width:420px;margin:40px auto;padding:16px"><h2>Create first Seva360 admin</h2><form method="post" action="/setup/first-admin"><label>Setup token</label><input name="token" type="password" required style="display:block;width:100%;padding:10px;margin:8px 0 16px"><label>New admin password (minimum 8 characters)</label><input name="password" type="password" minlength="8" required style="display:block;width:100%;padding:10px;margin:8px 0 16px"><button type="submit" style="padding:12px 20px">Create admin1</button></form></body></html>`);
  } catch (error) { next(error); }
});

app.post("/setup/first-admin", async (req, res, next) => {
  try {
    const expected = process.env.ADMIN_SETUP_TOKEN || "";
    const supplied = String(req.body.token || "");
    const crypto = require("crypto");
    const a = Buffer.from(expected);
    const b = Buffer.from(supplied);
    const tokenValid = expected.length >= 32 && a.length === b.length && crypto.timingSafeEqual(a, b);
    if (!tokenValid) return res.status(403).send("Invalid setup token.");
    const adminExists = await User.exists({ role: "admin" });
    if (adminExists) return res.status(410).send("An administrator already exists. Setup is closed.");
    const password = String(req.body.password || "");
    if (password.length < 8 || password.length > 200) {
      return res.status(400).send("Password must be 8 to 200 characters.");
    }
    await User.create({
      username: "admin1",
      passwordHash: await bcrypt.hash(password, 12),
      role: "admin",
      fullName: "Seva360 Administrator",
      isActive: true,
      allowedForMap: false
    });
    res.status(201).send("Admin account admin1 created. Remove ADMIN_SETUP_TOKEN from Render Environment now, then sign in.");
  } catch (error) {
    if (error && error.code === 11000) return res.status(409).send("admin1 already exists.");
    next(error);
  }
});

app.use((req, res) => res.status(404).send("Page not found."));

app.use((error, req, res, next) => {
  console.error("Seva360 request error:", error.message);
  if (res.headersSent) return next(error);
  const status = Number.isInteger(error.status) && error.status >= 400 && error.status < 500 ? error.status : 500;
  res.status(status).json({ error: status === 500 ? "Internal server error." : error.message });
});

console.log("Seva360 startup: beginning MongoDB connection.");

mongoose.connection.on("connected", () => {
  console.log("Seva360 database status: connected.");
});
mongoose.connection.on("disconnected", () => {
  console.error("Seva360 database status: disconnected.");
});
mongoose.connection.on("error", (error) => {
  console.error("Seva360 database event:", error.message);
});

mongoose
  .connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 10000,
    connectTimeoutMS: 10000
  })
  .then(() => {
    console.log("Seva360 startup: MongoDB connection established.");
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Seva360 server running on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error("Seva360 startup: MongoDB connection failed:", error.message);
    process.exit(1);
  });
