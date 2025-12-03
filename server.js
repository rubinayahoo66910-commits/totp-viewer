import express from "express";
import OTPAuth from "otpauth";

const app = express();
const PORT = process.env.PORT || 3000;

// Get raw secret from environment variable
const rawSecret = process.env.TOTP_SECRET_RAW;

function normalizeToBase32(input) {
  if (!input) return "";
  let s = input;
  try {
    s = decodeURIComponent(s); // turn %20 into spaces
  } catch {
    // ignore decoding errors
  }
  s = s.replace(/\s+/g, ""); // remove spaces
  s = s.toUpperCase();       // base32 format uses A–Z 2–7
  return s;
}

const base32 = normalizeToBase32(rawSecret || "");
const secret = base32 ? OTPAuth.Secret.fromB32(base32) : null;

// Match totp.danhersam.com settings
const totp = new OTPAuth.TOTP({
  secret,
  digits: 6,
  period: 30,
  algorithm: "SHA1"
});

app.get("/", (req, res) => {
  if (!secret) {
    return res.status(500).send("TOTP secret not configured.");
  }

  const now = Date.now();
  const remaining = 30 - Math.floor((now / 1000) % 30);
  const code = totp.generate();

  res.send(`
    <!doctype html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>TOTP Code</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <style>
          body {
            font-family: system-ui, sans-serif;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            min-height: 100vh;
            background: #0f172a;
            color: #e5e7eb;
          }
          .card {
            background: #020617;
            padding: 2rem 3rem;
            border-radius: 1.5rem;
            box-shadow: 0 20px 40px rgba(0,0,0,0.5);
            text-align: center;
            max-width: 360px;
            width: 100%;
          }
          .label {
            font-size: 0.9rem;
            text-transform: uppercase;
            letter-spacing: 0.15em;
            color: #9ca3af;
            margin-bottom: 0.5rem;
          }
          .code {
            font-size: 3.2rem;
            letter-spacing: 0.25em;
            font-weight: 600;
            margin: 0.75rem 0 1.25rem 0;
          }
          .timer {
            font-size: 0.9rem;
            color: #9ca3af;
          }
          .progress {
            margin-top: 0.75rem;
            height: 4px;
            border-radius: 999px;
            background: #111827;
            overflow: hidden;
          }
          .progress-inner {
            height: 100%;
            background: #22c55e;
            transform-origin: left;
          }
        </style>
      </head>
      <body>
        <div class="card">
          <div class="label">One-time code</div>
          <div class="code">${code}</div>
          <div class="timer">
            Refreshes in <span id="remaining">${remaining}</span> seconds
          </div>
          <div class="progress">
            <div id="bar" class="progress-inner"></div>
          </div>
        </div>
        <script>
          const total = 30;
          let remaining = ${remaining};
          const remainingEl = document.getElementById("remaining");
          const bar = document.getElementById("bar");

          function updateBar() {
            const ratio = remaining / total;
            bar.style.transform = "scaleX(" + ratio + ")";
          }

          updateBar();

          setInterval(() => {
            remaining -= 1;
            if (remaining <= 0) {
              window.location.reload();
            } else {
              remainingEl.textContent = remaining;
              updateBar();
            }
          }, 1000);
        </script>
      </body>
    </html>
  `);
});

app.listen(PORT, () => {
  console.log(`TOTP viewer listening on port ${PORT}`);
});
