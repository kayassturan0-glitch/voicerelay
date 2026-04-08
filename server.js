const http = require("http");
const WebSocket = require("ws");

const port = Number(process.env.PORT || 10000);
const range = Number(process.env.VOICE_RANGE || 7);

const clients = new Set();

const server = http.createServer((req, res) => {
  if (req.url === "/" || req.url === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true, clients: clients.size, range }));
    return;
  }
  res.writeHead(404);
  res.end("Not Found");
});

const wss = new WebSocket.Server({ server, path: "/voice" });

wss.on("connection", (ws) => {
  const client = {
    ws,
    username: "",
    serverId: "",
    x: 0,
    y: 0,
    z: 0,
    dimension: 0,
    talking: false
  };

  clients.add(client);
  send(ws, "STATUS|Connected");

  ws.on("message", (raw) => {
    const msg = raw.toString();
    const parts = msg.split("|");
    const type = parts[0];

    if (type === "HELLO") {
      client.username = safe(parts[1]);
      client.serverId = safe(parts[2]);
      return;
    }

    if (type === "POS") {
      client.x = num(parts[1]);
      client.y = num(parts[2]);
      client.z = num(parts[3]);
      client.dimension = intNum(parts[4]);
      client.talking = parts[5] === "1";
      send(client.ws, "NEARBY|" + countNearby(client));
      return;
    }

    if (type === "MIC") {
      const audio = parts.slice(1).join("|");
      for (const other of clients) {
        if (other === client) {
          continue;
        }
        if (!matches(client, other)) {
          continue;
        }
        send(other.ws, "AUDIO|" + client.username + "|" + audio);
      }
    }
  });

  ws.on("close", () => {
    clients.delete(client);
  });

  ws.on("error", () => {
    clients.delete(client);
  });
});

server.listen(port, () => {
  console.log("[Aura Voice Relay] listening on", port);
});

function send(ws, payload) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(payload);
  }
}

function countNearby(source) {
  let count = 0;
  for (const other of clients) {
    if (other !== source && matches(source, other)) {
      count++;
    }
  }
  return count;
}

function matches(a, b) {
  if (!a.serverId || !b.serverId) {
    return false;
  }
  if (a.serverId !== b.serverId) {
    return false;
  }
  if (a.dimension !== b.dimension) {
    return false;
  }
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return dx * dx + dy * dy + dz * dz <= range * range;
}

function safe(value) {
  return (value || "").replace(/\|/g, "_").trim().toLowerCase();
}

function num(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function intNum(value) {
  const n = parseInt(value, 10);
  return Number.isFinite(n) ? n : 0;
}
