# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is an **MCP (Model Context Protocol) server** that demonstrates **parameter elicitation** - a feature where the server requests missing parameters one at a time from the client, creating an interactive, conversational flow instead of failing with validation errors.

The server provides two filesystem tools (`create_file` and `delete_file`) and implements the full MCP elicitation specification.

## Key Architecture Patterns

### Elicitation Flow Design

The core pattern is **one-parameter-at-a-time elicitation**:

1. Tool is called with missing parameters
2. Server checks for missing params in a **specific order**
3. Returns elicitation response for the **first missing parameter only**
4. Client provides that parameter and retries
5. Repeat until all parameters are collected

**Critical Implementation Detail**: The parameter checking must use sequential `if` statements (not collecting into an array), so that only the first missing parameter is detected:

```javascript
// CORRECT - One at a time
if (!args.filename) {
  return elicitationResponse("filename", "...");
}
if (!args.content) {
  return elicitationResponse("content", "...");
}

// INCORRECT - Would ask for multiple params
const missing = [];
if (!args.filename) missing.push({name: "filename"});
if (!args.content) missing.push({name: "content"});
```

### Elicitation Response Structure

Every elicitation response must include:

```javascript
{
  content: [{ type: "text", text: "User-friendly message" }],
  _meta: {
    parameterElicitation: {
      missingParameters: [
        { name: "param_name", reason: "Why we need this parameter" }
      ],
      actions: [
        { type: "decline", label: "Decline" },
        { type: "cancel", label: "Cancel" }
      ]
    }
  }
}
```

The `actions` array (Decline/Cancel) is **required** for proper UX.

### Parameter Ordering

**create_file**: `filename` → `content` → `location` → `custom_path` (if location="custom") → then either:
  - `confirm_creation` (if file doesn't exist)
  - `confirm_append` (if file exists)

**delete_file**: `file_path` → then either:
  - `confirm_deletion` (if file exists)
  - `acknowledge_not_found` (if file doesn't exist)

Both tools check file existence after gathering all required information and branch the elicitation flow accordingly. This ordering is tested in `test.js` and must be maintained.

## Development Commands

### Testing
```bash
npm test                    # Run all unit tests
npm test -- --watch        # Watch mode (not configured by default)
```

### Demo/Development
```bash
npm run inspector          # Launch MCP Inspector in browser
./demo.sh                  # Launch with helpful intro message
```

The MCP Inspector is the **primary development tool** - it shows the full elicitation flow including `_meta` structures that Claude Desktop doesn't yet support.

### Running the Server
```bash
npm start                  # Start server on stdio (for MCP clients)
node index.js              # Same as above
```

## Testing Guidelines

Tests are in `test.js` using Node's built-in test runner.

**What to test when modifying elicitation logic**:
1. That only **ONE** missing parameter is returned per call
2. Parameters are requested in the correct **order**
3. `actions` array is included with Decline/Cancel
4. File operations complete successfully with all params provided

The test pattern simulates tool calls directly (doesn't use the MCP SDK's internal handler system) because it's simpler and more reliable.

## Current Elicitation Support Status

- ✅ **MCP Inspector**: Full support - use this for development/demos
- ⏳ **Claude Desktop**: Not yet supported (as of Oct 2025, feature requests open)
- ✅ **Server Implementation**: Fully spec-compliant

The code is written for the MCP spec, not for any specific client's current capabilities.

## File Structure

- `index.js` - Main MCP server with elicitation logic
- `test.js` - Unit tests for elicitation behavior
- `demo.sh` - Quick demo launcher script
- `DEMO_GUIDE.md` - Step-by-step walkthrough for presentations

## Important Notes for Modifications

1. **Maintain Sequential Parameter Checks**: Don't refactor to collect all missing params into an array - this breaks the one-at-a-time flow

2. **Server Capabilities**: Must advertise `elicitation: {}` in capabilities for spec compliance

3. **Node Version**: Requires Node.js v16+ for ES modules and `fs/promises` support. Use `{ promises as fs } from "fs"` import pattern for compatibility.

4. **Path Resolution**: `resolvePath()` helper handles both absolute and relative paths. Always resolve user-provided paths before file operations.

5. **Create File Flow**: The `create_file` tool checks file existence after gathering all parameters (filename, content, location, custom_path):
   - **If file doesn't exist**: Elicit `confirm_creation` to confirm new file creation
   - **If file exists**: Elicit `confirm_append` to ask if user wants to append content

   This prevents accidental overwrites and gives users explicit control over file operations.

6. **Delete File Flow**: The `delete_file` tool checks file existence after receiving `file_path`:
   - **If file exists**: Elicit `confirm_deletion` with the resolved path
   - **If file doesn't exist**: Elicit `acknowledge_not_found` to let user acknowledge gracefully

   This prevents errors and creates a better UX - the user can acknowledge the file is missing rather than seeing an error message.
