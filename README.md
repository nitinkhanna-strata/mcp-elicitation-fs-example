# MCP Filesystem Server with Elicitation

<div align="center">

**A reference implementation of the Model Context Protocol (MCP) with server-initiated parameter elicitation**

[![MCP](https://img.shields.io/badge/MCP-1.0-blue.svg)](https://modelcontextprotocol.io)
[![Node.js](https://img.shields.io/badge/Node.js-16%2B-green.svg)](https://nodejs.org)
[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

[Quick Start](#quick-start) • [Features](#features) • [Demo](#demo) • [Documentation](#documentation)

</div>

---

## Overview

This project demonstrates **MCP Parameter Elicitation** - a powerful feature that allows MCP servers to interactively request missing information from users, creating a conversational flow instead of failing with errors.

### What is MCP Elicitation?

Instead of requiring all parameters upfront, elicitation enables servers to:
- 🎯 **Ask for parameters one-at-a-time** in a natural, guided flow
- ✅ **Validate inputs** and branch logic based on context (e.g., file exists vs. doesn't exist)
- 🔘 **Provide interactive buttons** for confirmations (Decline/Cancel/Accept)
- 🔄 **Alternate between Tools and Elicitations** for step-by-step user guidance

### Key Features

- ✨ **Server-Initiated Elicitation** - Uses `server.elicitInput()` API for true interactive flows
- 📁 **File Operations** - Create and delete files with intelligent prompts
- 🎨 **User-Friendly UX** - Clear messages, helpful options, confirmation dialogs
- 🧪 **Production-Ready** - Comprehensive error handling and 30-second timeouts
- 🔍 **Fully Testable** - Demo with MCP Inspector, includes unit tests

---

## Table of Contents

- [Quick Start](#quick-start)
- [Installation](#installation)
- [Demo](#demo)
- [How It Works](#how-it-works)
- [Usage Examples](#usage-examples)
- [Tools Reference](#tools-reference)
- [Configuration](#configuration)
- [Testing](#testing)
- [Project Structure](#project-structure)
- [Contributing](#contributing)
- [License](#license)

---

## Quick Start

```bash
# 1. Clone and install
git clone <repository-url>
cd mcp-elicitation-fs-example
npm install

# 2. Launch MCP Inspector for interactive testing
npm run inspector

# 3. In the Inspector UI:
#    - Go to Tools → create_file
#    - Call with empty params: {}
#    - Watch as elicitations appear in the Elicitations tab!
```

---

## Installation

### Prerequisites

- **Node.js 16+** (tested with v24.9.0)
- **npm** or **yarn**

### Steps

```bash
# Install dependencies
npm install

# Make the server executable (optional)
chmod +x index.js
```

---

## Demo

### Launch the MCP Inspector

The **MCP Inspector** is a browser-based testing tool that lets you interact with the server and see elicitation requests in real-time.

```bash
# Option 1: Use the demo script
./demo.sh

# Option 2: Run directly
npm run inspector
```

The Inspector will automatically open in your browser at `http://localhost:6274`

### Try the Elicitation Flow

1. **Navigate to Tools** in the left sidebar
2. **Select `create_file`**
3. **Call with no parameters**: `{}`
4. **Watch the magic happen** ✨
   - Elicitation request appears in the **Elicitations tab**
   - Provide the filename
   - Control returns to Tool, then another elicitation for location
   - Continue the guided flow until file creation completes

**📖 For detailed step-by-step instructions, see [DEMO_GUIDE.md](DEMO_GUIDE.md)**

---

## How It Works

### Elicitation Flow Architecture

This implementation uses **server-initiated elicitation** with `server.elicitInput()`:

```javascript
// Server requests missing parameter
const result = await server.elicitInput({
  message: "Please provide a filename",
  requestedSchema: {
    type: "object",
    properties: {
      filename: { type: "string", description: "Name of the file" }
    },
    required: ["filename"]
  }
}, { timeout: 30000 });

// Handle user response
if (result.action === "accept") {
  args.filename = result.content.filename;
  // Continue processing...
}
```

### Flow Diagram

```
┌─────────────┐
│ Tool Called │
│   (Tools)   │
└──────┬──────┘
       │
       ▼
┌─────────────────┐
│  Elicit Param   │
│ (Elicitations)  │
└──────┬──────────┘
       │
       ▼
┌─────────────────┐
│ User Responds   │
└──────┬──────────┘
       │
       ▼
┌─────────────────┐
│ Process Input   │
│    (Tools)      │
└──────┬──────────┘
       │
       ▼
    Repeat or Complete
```

### create_file Flow

1. **Filename** → 2. **Location** (documents/custom) → 3. **Custom Path** (if custom) → 4. **File Check** → 5a. **Confirm Append** (if exists) → 5b. **Request Content** → 6. **Success**

OR

5b. **Request Content** (if new) → 6. **Confirm Creation** → 7. **Success**

### delete_file Flow

1. **File Path** → 2. **File Check** → 3a. **Confirm Deletion** (if exists) → 4. **Success**

OR

3b. **Acknowledge Not Found** (if missing) → 4. **No Action**

---

## Usage Examples

### Creating a New File

```
User: [Calls create_file with {}]

Elicitation: Please provide a filename
User: demo.txt

Elicitation: Choose location (documents/custom)
User: documents

Elicitation: File will be created. Confirm?
User: true

Tool Response: ✅ Successfully created: /Users/you/Documents/demo.txt
```

### Appending to Existing File

```
User: [Calls create_file with {}]

Elicitation: Please provide a filename
User: existing.txt

Elicitation: Choose location
User: documents

Elicitation: File exists. Append content?
User: true

Elicitation: Provide content to append
User: Additional text

Tool Response: ✅ Successfully appended to: /Users/you/Documents/existing.txt
```

### Deleting a File

```
User: [Calls delete_file with {}]

Elicitation: Provide file path
User: ~/Documents/demo.txt

Elicitation: File exists. Confirm deletion?
User: true

Tool Response: ✅ Successfully deleted: /Users/you/Documents/demo.txt
```

---

## Tools Reference

### `create_file`

Creates a new file or appends to an existing file with interactive parameter collection.

**Elicited Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| `filename` | string | Name of the file to create |
| `location` | enum | `"documents"` or `"custom"` |
| `custom_path` | string | Directory path (only if location is "custom") |
| `confirm_append` | boolean | Confirm appending to existing file |
| `content` | string | Content to write/append |
| `confirm_creation` | boolean | Confirm creating new file |

**Flow:** filename → location → [custom_path] → [file check] → [append confirm OR content] → [creation confirm] → success

---

### `delete_file`

Deletes a file after confirmation, or acknowledges if file doesn't exist.

**Elicited Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| `file_path` | string | Path to file (absolute or relative) |
| `confirm_deletion` | boolean | Confirm deletion (if file exists) |
| `acknowledge_not_found` | boolean | Acknowledge missing file (if doesn't exist) |

**Flow:** file_path → [file check] → [delete confirm OR acknowledge] → success/acknowledged

---

## Configuration

### For Claude Desktop

Add this to your Claude Desktop configuration:

**macOS:** `~/Library/Application Support/Claude/claude_desktop_config.json`
**Windows:** `%APPDATA%/Claude/claude_desktop_config.json`

```json
{
  "mcpServers": {
    "filesystem-elicitation": {
      "command": "/path/to/node",
      "args": ["/path/to/mcp-elicitation-fs-example/index.js"]
    }
  }
}
```

> **Note:** Use the full path to Node.js v16+. Run `which node` to find your Node.js path.

### Server Capabilities

```javascript
{
  capabilities: {
    tools: {},
    elicitation: {}  // ✅ Advertises elicitation support
  }
}
```

---

## Testing

### Manual Testing with MCP Inspector

```bash
npm run inspector
```

The Inspector provides:
- 🔍 **Real-time elicitation visualization** in the Elicitations tab
- 🛠️ **Interactive tool testing** with JSON input
- 📊 **Response inspection** with full metadata

### Automated Unit Tests

```bash
npm test
```

**Test Coverage:**
- ✅ One-parameter-at-a-time elicitation
- ✅ Correct parameter ordering
- ✅ File existence branching logic
- ✅ Confirmation flows (create/append/delete)
- ✅ Error handling and edge cases

---

## Project Structure

```
.
├── index.js              # Main MCP server with elicitation
├── test.js               # Unit tests
├── demo.sh               # Quick demo launcher
├── package.json          # Dependencies and scripts
├── README.md             # This file
├── DEMO_GUIDE.md         # Detailed demo walkthrough
├── CLAUDE.md             # Developer guidance
└── test-inspector.md     # Inspector testing guide
```

---

## Important Notes

### Elicitation Support Status

| Client | Status | Notes |
|--------|--------|-------|
| **MCP Inspector** | ✅ Full Support | Elicitations tab shows all requests |
| **Claude Desktop** | ⏳ Not Yet | Feature requests open (as of Oct 2025) |
| **This Server** | ✅ Production Ready | Fully implements MCP Elicitation spec |

### Branch Information

- **`main`** *(current)*: Uses server-initiated elicitation with `server.elicitInput()`
  - Shows elicitation requests in Inspector's **Elicitations tab**
  - Recommended for testing and demonstrating the elicitation flow
- **`broken-elicitInput-flow`**: Initial implementation attempt (for reference only)

This branch demonstrates the server-initiated elicitation pattern that shows requests in the Inspector's Elicitations tab.

---

## Contributing

Contributions are welcome! This is a reference implementation for learning and demonstrating MCP elicitation.

### Ideas for Contributions

- 🎨 Additional file operations (read, move, copy)
- 🔐 Permission handling and validation
- 📝 More comprehensive error messages
- 🌍 Internationalization (i18n)
- 📚 Additional documentation and examples

---

## Resources

- 📖 [MCP Specification](https://modelcontextprotocol.io)
- 🔧 [MCP SDK Documentation](https://github.com/modelcontextprotocol/sdk)
- 🔍 [MCP Inspector](https://github.com/modelcontextprotocol/inspector)
- 💬 [MCP Community Discussions](https://github.com/modelcontextprotocol/discussions)

---

## License

MIT License - see [LICENSE](LICENSE) file for details

---

<div align="center">

**Built with ❤️ as a reference implementation for MCP Elicitation**

[Report Bug](../../issues) • [Request Feature](../../issues)

</div>
