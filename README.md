# FacefxLive MCP Server (`facefxlive-mcp`)

[![M8ven Score](https://m8ven.ai/badge/mcp/facefxlive-facefxlive-mcp-7sk6xn?v=f2a4de232ba1f087f24d4a1c5dedaae7)](https://m8ven.ai/mcp/facefxlive-facefxlive-mcp-7sk6xn?s=readme)

Control **FacefxLive** real-time 60 FPS 3D face filters, animated 3D headgear, timed stream alerts, and Virtual Camera directly from **Claude Desktop, Cursor, Windsurf, or any MCP-compatible AI agent**.

- **100% Local & Private**: Communicates strictly over localhost (`http://127.0.0.1:41235`). Zero camera frames ever leave your PC.
- **Built for Streamers & Creators**: Works seamlessly alongside OBS Studio, Twitch, TikTok Live Studio, Zoom, and Discord.
- **Download FacefxLive**: [https://facefxlive.com](https://facefxlive.com) (free starter effects included).

## Available MCP Tools

| Tool | Description |
| :--- | :--- |
| `get_camera_status` | Check active filter, app version, and Virtual Camera status |
| `list_face_filters` | List all available 3D face filters and animated 3D headgear |
| `apply_3d_filter` | Switch to any 3D filter (e.g. `tiger`, `aging`, `panda`, `fox`) |
| `trigger_timed_filter` | Temporarily apply a filter for 1–300 seconds, then auto-revert |
| `clear_all_filters` | Instantly clear all active filters (`All Off`) |
| `set_virtual_camera` | Turn FacefxLive Virtual Camera on or off |

## Quick Setup (Claude Desktop / Cursor)

Add this to your MCP configuration (`claude_desktop_config.json` or `.cursor/mcp.json`):

```json
{
  "mcpServers": {
    "facefxlive": {
      "command": "npx",
      "args": ["-y", "facefxlive-mcp"]
    }
  }
}
```

## Example Prompts
- *"Show me which 3D face filters are available in FacefxLive."*
- *"Put the AI Aging filter on my camera at 60% intensity."*
- *"Trigger the 3D Panda headgear for 8 seconds, then switch back automatically."*
- *"Turn off all filters right now."*

## License
MIT
