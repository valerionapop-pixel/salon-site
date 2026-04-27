/**
 * Локальный сервер сайта + API записи + Telegram-уведомления.
 * ENV:
 * - PORT=8080
 * - TELEGRAM_BOT_TOKEN=123:abc
 * - TELEGRAM_BOT_USERNAME=my_bot_name (без @)
 * - TELEGRAM_ADMIN_CHAT_ID=123456789
 */
const http = require("http");
const fs = require("fs");
const path = require("path");
const https = require("https");
const crypto = require("crypto");
const { execFile } = require("child_process");

const root = __dirname;
const port = Number(process.env.PORT) || 8080;
const dataDir = path.join(root, "data");
const bookingsFile = path.join(dataDir, "bookings.json");
const stateFile = path.join(dataDir, "telegram-state.json");
const SALON_PHONE = "+79525571363";
const OPEN_HOUR = 10;
const CLOSE_HOUR = 21;
const SLOT_MINUTES = 60;

function loadDotEnv() {
  const envPath = path.join(root, ".env");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const idx = trimmed.indexOf("=");
    if (idx <= 0) continue;
    const key = trimmed.slice(0, idx).trim();
    const value = trimmed.slice(idx + 1).trim().replace(/^"(.*)"$/, "$1");
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

loadDotEnv();

const TELEGRAM_BOT_TOKEN = (process.env.TELEGRAM_BOT_TOKEN || "").trim();
const TELEGRAM_BOT_USERNAME = (process.env.TELEGRAM_BOT_USERNAME || "").replace("@", "").trim();
const TELEGRAM_ADMIN_CHAT_ID = (process.env.TELEGRAM_ADMIN_CHAT_ID || "").trim();

const mime = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

function ensureDataFiles() {
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  if (!fs.existsSync(bookingsFile)) {
    fs.writeFileSync(bookingsFile, JSON.stringify({ bookings: [] }, null, 2));
  }
  if (!fs.existsSync(stateFile)) {
    fs.writeFileSync(stateFile, JSON.stringify({ updateOffset: 0 }, null, 2));
  }
}

function readJson(filePath, fallback) {
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (error) {
    return fallback;
  }
}

function writeJson(filePath, value) {
  fs.writeFileSync(filePath, JSON.stringify(value, null, 2));
}

function formatDate(dateString) {
  const date = new Date(dateString + "T00:00:00");
  if (Number.isNaN(date.getTime())) return dateString;
  return new Intl.DateTimeFormat("ru-RU", { day: "2-digit", month: "2-digit", year: "numeric" }).format(date);
}

function sanitizePhone(phone) {
  return String(phone || "")
    .replace(/[^\d+]/g, "")
    .trim();
}

function createDailySlots() {
  const slots = [];
  for (let hour = OPEN_HOUR; hour < CLOSE_HOUR; hour += 1) {
    for (let minute = 0; minute < 60; minute += SLOT_MINUTES) {
      const hh = String(hour).padStart(2, "0");
      const mm = String(minute).padStart(2, "0");
      slots.push(hh + ":" + mm);
    }
  }
  return slots;
}

function getAvailableSlots(date, bookings) {
  const allSlots = createDailySlots();
  const booked = new Set(
    bookings
      .filter((item) => item.date === date && item.status !== "cancelled")
      .map((item) => item.time)
  );
  return allSlots.filter((slot) => !booked.has(slot));
}

function readBookings() {
  const raw = readJson(bookingsFile, { bookings: [] });
  return Array.isArray(raw.bookings) ? raw.bookings : [];
}

function saveBookings(bookings) {
  writeJson(bookingsFile, { bookings });
}

function sendJson(res, code, payload) {
  res.writeHead(code, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload));
}

function readRequestBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 1_000_000) {
        reject(new Error("Payload too large"));
      }
    });
    req.on("end", () => resolve(body));
    req.on("error", reject);
  });
}

function telegramRequest(method, params) {
  if (!TELEGRAM_BOT_TOKEN) return Promise.resolve({ ok: false, skipped: true });
  return new Promise((resolve) => {
    const payload = JSON.stringify(params || {});
    const req = https.request(
      {
        hostname: "api.telegram.org",
        family: 4,
        path: "/bot" + TELEGRAM_BOT_TOKEN + "/" + method,
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(payload),
        },
      },
      (res) => {
        let raw = "";
        res.on("data", (chunk) => {
          raw += chunk;
        });
        res.on("end", () => {
          try {
            resolve(JSON.parse(raw));
          } catch (error) {
            resolve({ ok: false, error: "Invalid Telegram JSON response" });
          }
        });
      }
    );
    req.on("error", (error) => {
      telegramRequestViaPowerShell(method, params).then((fallback) => {
        if (fallback && fallback.ok) {
          console.log("Telegram: отправлено через PowerShell fallback.");
          resolve(fallback);
          return;
        }
        resolve({
          ok: false,
          error: "Telegram request failed",
          code: error && error.code ? String(error.code) : "",
          message: error && error.message ? String(error.message) : "",
          fallback,
        });
      });
    });
    req.write(payload);
    req.end();
  });
}

function telegramRequestViaPowerShell(method, params) {
  return new Promise((resolve) => {
    const payload = JSON.stringify(params || {});
    const psScript =
      "$token=$env:TG_TOKEN;$method=$env:TG_METHOD;$json=$env:TG_PAYLOAD;" +
      "$uri='https://api.telegram.org/bot'+$token+'/'+$method;" +
      "Invoke-RestMethod -Method Post -Uri $uri -ContentType 'application/json' -Body $json | " +
      "ConvertTo-Json -Depth 100 -Compress";

    execFile(
      "powershell",
      ["-NoProfile", "-Command", psScript],
      {
        timeout: 15000,
        windowsHide: true,
        env: {
          ...process.env,
          TG_TOKEN: TELEGRAM_BOT_TOKEN,
          TG_METHOD: String(method || ""),
          TG_PAYLOAD: payload,
        },
      },
      (error, stdout) => {
        if (error) {
          resolve({
            ok: false,
            error: "PowerShell fallback failed",
            code: error && error.code ? String(error.code) : "",
            message: error && error.message ? String(error.message) : "",
          });
          return;
        }
        try {
          resolve(JSON.parse(stdout));
        } catch (parseError) {
          resolve({ ok: false, error: "Invalid PowerShell Telegram JSON response" });
        }
      }
    );
  });
}

async function notifyAdminAboutBooking(booking) {
  if (!TELEGRAM_ADMIN_CHAT_ID) return;
  const lines = [
    "Новая запись в Luxe Nails",
    "",
    "Услуга: " + booking.service,
    "Дата: " + formatDate(booking.date),
    "Время: " + booking.time,
    "Мастер: " + booking.master,
    "Телефон: " + booking.phone,
    "Telegram-подписка: " + (booking.subscribeTelegram ? "да" : "нет"),
  ];
  const response = await telegramRequest("sendMessage", {
    chat_id: TELEGRAM_ADMIN_CHAT_ID,
    text: lines.join("\n"),
  });
  if (!response.ok) {
    console.log("Telegram: ошибка отправки админу:", response);
    return;
  }
  console.log("Telegram: уведомление админу отправлено. bookingId=" + booking.id);
}

async function notifyClientBinding(chatId, booking) {
  const text =
    "Вы подписаны на уведомления о записи.\n\n" +
    "Запись подтверждена:\n" +
    booking.service +
    "\n" +
    formatDate(booking.date) +
    " в " +
    booking.time +
    "\nМастер: " +
    booking.master +
    "\nТелефон салона: " +
    SALON_PHONE;
  const response = await telegramRequest("sendMessage", { chat_id: chatId, text });
  if (!response.ok) {
    console.log("Telegram: ошибка отправки клиенту:", response);
    return;
  }
  console.log("Telegram: подтверждение клиенту отправлено. bookingId=" + booking.id);
}

function notifyAdminAboutBookingInBackground(booking) {
  setImmediate(() => {
    notifyAdminAboutBooking(booking).catch((error) => {
      console.log("Telegram: фоновая ошибка уведомления админу:", error && error.message ? error.message : error);
    });
  });
}

async function processTelegramStart(text, chatId) {
  const match = String(text || "").match(/^\/start(?:\s+bind_([a-zA-Z0-9_-]+))?/);
  if (!match || !match[1]) return;

  const bindToken = match[1];
  const bookings = readBookings();
  const target = bookings.find((item) => item.bindToken === bindToken);
  if (!target) {
    await telegramRequest("sendMessage", {
      chat_id: chatId,
      text: "Ссылка привязки недействительна или устарела. Оставьте запись снова на сайте.",
    });
    return;
  }

  target.telegramChatId = String(chatId);
  target.telegramBoundAt = new Date().toISOString();
  saveBookings(bookings);
  await notifyClientBinding(chatId, target);
}

let telegramPollTimer = null;
async function pollTelegramUpdates() {
  if (!TELEGRAM_BOT_TOKEN) return;
  const state = readJson(stateFile, { updateOffset: 0 });
  const offset = Number(state.updateOffset || 0);
  const response = await telegramRequest("getUpdates", {
    offset,
    timeout: 0,
    allowed_updates: ["message"],
  });
  if (!response.ok || !Array.isArray(response.result)) return;

  let nextOffset = offset;
  for (const update of response.result) {
    nextOffset = Math.max(nextOffset, Number(update.update_id || 0) + 1);
    if (!update.message || !update.message.chat) continue;
    const text = update.message.text || "";
    const chatId = update.message.chat.id;
    await processTelegramStart(text, chatId);
  }

  if (nextOffset !== offset) {
    writeJson(stateFile, { updateOffset: nextOffset });
  }
}

function startTelegramPolling() {
  if (!TELEGRAM_BOT_TOKEN) {
    console.log("Telegram: BOT_TOKEN не задан, уведомления отключены.");
    return;
  }
  console.log("Telegram: polling включён.");
  telegramPollTimer = setInterval(() => {
    pollTelegramUpdates().catch(() => {});
  }, 5000);
  pollTelegramUpdates().catch(() => {});
}

function getTelegramBindUrl(bindToken) {
  if (!TELEGRAM_BOT_USERNAME || !bindToken) return "";
  return "https://t.me/" + TELEGRAM_BOT_USERNAME + "?start=bind_" + bindToken;
}

function isValidDate(date) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(date || ""));
}

function isValidTime(time) {
  return /^\d{2}:\d{2}$/.test(String(time || ""));
}

async function handleApi(req, res, url) {
  if (req.method === "GET" && url.pathname === "/api/slots") {
    const date = (url.searchParams.get("date") || "").trim();
    if (!isValidDate(date)) {
      return sendJson(res, 400, { error: "Некорректная дата." });
    }
    const slots = getAvailableSlots(date, readBookings());
    return sendJson(res, 200, { date, slots });
  }

  if (req.method === "POST" && url.pathname === "/api/bookings") {
    const raw = await readRequestBody(req);
    let body = {};
    try {
      body = JSON.parse(raw || "{}");
    } catch (error) {
      return sendJson(res, 400, { error: "Некорректный JSON." });
    }

    const service = String(body.service || "").trim();
    const master = String(body.master || "").trim();
    const date = String(body.date || "").trim();
    const time = String(body.time || "").trim();
    const phone = sanitizePhone(body.phone);
    const subscribeTelegram = Boolean(body.subscribeTelegram);

    if (!service || !master || !isValidDate(date) || !isValidTime(time) || !phone) {
      return sendJson(res, 400, { error: "Заполните услугу, мастера, дату, время и телефон." });
    }

    const bookings = readBookings();
    const available = getAvailableSlots(date, bookings);
    if (!available.includes(time)) {
      return sendJson(res, 409, { error: "Этот слот уже занят. Выберите другое время." });
    }

    const id = crypto.randomUUID();
    const bindToken = subscribeTelegram ? crypto.randomBytes(10).toString("hex") : "";
    const booking = {
      id,
      service,
      master,
      date,
      time,
      phone,
      subscribeTelegram,
      bindToken,
      telegramChatId: "",
      status: "new",
      createdAt: new Date().toISOString(),
    };

    bookings.push(booking);
    saveBookings(bookings);
    // Не блокируем ответ пользователю из-за медленной сети Telegram.
    notifyAdminAboutBookingInBackground(booking);

    const telegramBindUrl = getTelegramBindUrl(bindToken);
    return sendJson(res, 201, {
      ok: true,
      bookingId: id,
      telegramBindUrl,
      telegramConfigured: Boolean(TELEGRAM_BOT_TOKEN && TELEGRAM_BOT_USERNAME),
    });
  }

  sendJson(res, 404, { error: "API route not found" });
}

function serveStatic(req, res, urlPath) {
  let safePath = decodeURIComponent(urlPath || "/");
  if (safePath === "/") safePath = "/index.html";

  const file = path.normalize(path.join(root, safePath));
  if (!file.startsWith(root)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }
  fs.readFile(file, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }
    const ext = path.extname(file).toLowerCase();
    res.writeHead(200, { "Content-Type": mime[ext] || "application/octet-stream" });
    res.end(data);
  });
}

ensureDataFiles();

const server = http.createServer((req, res) => {
  const url = new URL(req.url || "/", "http://127.0.0.1");
  if (url.pathname.startsWith("/api/")) {
    handleApi(req, res, url).catch((error) => {
      sendJson(res, 500, { error: "Внутренняя ошибка сервера." });
      console.error(error);
    });
    return;
  }
  serveStatic(req, res, url.pathname);
});

server.listen(port, "127.0.0.1", () => {
  console.log("Сайт: http://127.0.0.1:" + port);
  console.log("Остановка: Ctrl+C");
  if (!TELEGRAM_BOT_USERNAME) {
    console.log("Telegram: задайте TELEGRAM_BOT_USERNAME для ссылки привязки.");
  }
  if (!TELEGRAM_ADMIN_CHAT_ID) {
    console.log("Telegram: задайте TELEGRAM_ADMIN_CHAT_ID для уведомлений админу.");
  }
  startTelegramPolling();
});

process.on("SIGINT", () => {
  if (telegramPollTimer) clearInterval(telegramPollTimer);
  process.exit(0);
});
