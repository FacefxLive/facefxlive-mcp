#!/usr/bin/env node
/**
 * FacefxLive MCP Server (stdio JSON-RPC 2.0, zero external dependencies).
 * Bridges AI assistants (Claude Desktop, Cursor, Windsurf, AI VTuber agents)
 * to the local FacefxLive Windows app on http://127.0.0.1:41235.
 */
import readline from "node:readline";

const BASE_URL = (process.env.FACEFXLIVE_API_URL || "http://127.0.0.1:41235").replace(/\/+$/, "");
const API_KEY = (process.env.FACEFXLIVE_API_KEY || "").trim();
const SERVER_INFO = { name: "facefxlive-mcp", version: "1.0.0" };
const PROTOCOL_VERSION = "2024-11-05";

const TOOLS = [
  {
    name: "get_camera_status",
    title: "Get FacefxLive Status",
    description: "Check whether FacefxLive is running locally, which 3D face filter is currently active, and whether the Virtual Camera is turned on.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { title: "Get FacefxLive Status", readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
  {
    name: "list_face_filters",
    title: "List Available 3D Face Filters",
    description: "Return the full list of available FacefxLive 3D face filters, AI aging looks, and animated 3D headgear along with their IDs, categories, and lock status.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { title: "List Available 3D Face Filters", readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
  {
    name: "apply_3d_filter",
    title: "Apply 3D Face Filter",
    description: "Switch the live FacefxLive webcam feed to a specific 3D face filter or animated 3D headgear (e.g. 'tiger', 'aging', 'alien', 'panda', 'fox', 'mean_green_elf').",
    inputSchema: {
      type: "object",
      properties: {
        effect_id: { type: "string", description: "Filter ID from list_face_filters (e.g. 'tiger', 'aging', 'panda')." },
        strength: { type: "number", minimum: 0, maximum: 1, description: "Optional effect intensity from 0.0 to 1.0." },
      },
      required: ["effect_id"],
      additionalProperties: false,
    },
    annotations: { title: "Apply 3D Face Filter", readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
  {
    name: "trigger_timed_filter",
    title: "Trigger Timed 3D Filter Reaction",
    description: "Temporarily apply a 3D face filter or animated headgear for a set number of seconds (1-300s) and automatically revert to the previous look. Ideal for Twitch/TikTok stream alerts.",
    inputSchema: {
      type: "object",
      properties: {
        effect_id: { type: "string", description: "Filter ID from list_face_filters." },
        duration_sec: { type: "number", minimum: 1, maximum: 300, description: "Seconds before automatically reverting (e.g. 5 or 10)." },
        strength: { type: "number", minimum: 0, maximum: 1, description: "Optional effect intensity from 0.0 to 1.0." },
      },
      required: ["effect_id", "duration_sec"],
      additionalProperties: false,
    },
    annotations: { title: "Trigger Timed 3D Filter Reaction", readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
  },
  {
    name: "clear_all_filters",
    title: "Clear All Filters (All Off)",
    description: "Immediately remove all active FacefxLive filters and restore your natural webcam image.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { title: "Clear All Filters (All Off)", readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
  {
    name: "set_virtual_camera",
    title: "Control Virtual Camera",
    description: "Turn the FacefxLive Virtual Camera on or off (for OBS Studio, Twitch, TikTok Live Studio, Zoom, or Discord).",
    inputSchema: {
      type: "object",
      properties: {
        enabled: { type: "boolean", description: "True to turn Virtual Camera on, false to turn it off." },
      },
      required: ["enabled"],
      additionalProperties: false,
    },
    annotations: { title: "Control Virtual Camera", readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
];

async function callApi(path, body = null) {
  const headers = { "Content-Type": "application/json" };
  if (API_KEY) headers["X-Facefx-Key"] = API_KEY;
  let resp;
  try {
    resp = await fetch(`${BASE_URL}${path}`, {
      method: body === null ? "GET" : "POST",
      headers,
      body: body === null ? undefined : JSON.stringify(body),
    });
  } catch (err) {
    throw new Error(`Could not reach FacefxLive at ${BASE_URL}. Make sure FacefxLive is running on Windows. (${err.message})`);
  }
  const data = await resp.json().catch(() => ({ ok: false, error: `http_${resp.status}` }));
  if (!resp.ok || !data.ok) {
    throw new Error(data.error || `FacefxLive API returned HTTP ${resp.status}`);
  }
  return data;
}

async function handleToolCall(name, args = {}) {
  switch (name) {
    case "get_camera_status":
      return await callApi("/api/v1/health");
    case "list_face_filters":
      return await callApi("/api/v1/effects");
    case "apply_3d_filter":
      return await callApi("/api/v1/effect", {
        effect_id: args.effect_id,
        strength: args.strength,
        duration_sec: 0,
      });
    case "trigger_timed_filter":
      return await callApi("/api/v1/effect", {
        effect_id: args.effect_id,
        strength: args.strength,
        duration_sec: args.duration_sec,
      });
    case "clear_all_filters":
      return await callApi("/api/v1/clear", {});
    case "set_virtual_camera":
      return await callApi("/api/v1/vcam", { enabled: Boolean(args.enabled) });
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

function send(msg) {
  process.stdout.write(JSON.stringify(msg) + "\n");
}

async function processLine(line) {
  const trimmed = line.trim();
  if (!trimmed) return;
  let req;
  try {
    req = JSON.parse(trimmed);
  } catch {
    return;
  }
  const { id, method, params } = req;
  if (id === undefined || id === null) return; // Notification
  try {
    if (method === "initialize") {
      send({
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: PROTOCOL_VERSION,
          capabilities: { tools: {} },
          serverInfo: SERVER_INFO,
        },
      });
    } else if (method === "ping") {
      send({ jsonrpc: "2.0", id, result: {} });
    } else if (method === "tools/list") {
      send({ jsonrpc: "2.0", id, result: { tools: TOOLS } });
    } else if (method === "tools/call") {
      const data = await handleToolCall(params?.name, params?.arguments || {});
      send({
        jsonrpc: "2.0",
        id,
        result: {
          content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
          isError: false,
        },
      });
    } else {
      send({ jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${method}` } });
    }
  } catch (err) {
    if (method === "tools/call") {
      send({
        jsonrpc: "2.0",
        id,
        result: {
          content: [{ type: "text", text: `Error: ${err.message}` }],
          isError: true,
        },
      });
    } else {
      send({ jsonrpc: "2.0", id, error: { code: -32000, message: err.message } });
    }
  }
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
let queue = Promise.resolve();
rl.on("line", (line) => {
  queue = queue.then(() => processLine(line));
});
