# MCP Filesystem Server with Elicitation

A Model Context Protocol (MCP) server that provides file system operations with intelligent parameter elicitation.

> **🎯 Quick Demo**: Run `./demo.sh` or `npm run inspector` to test the elicitation flow in your browser!

## Features

- **Create Files**: Create files in your Documents folder or custom locations
- **Delete Files**: Delete files with confirmation prompts
- **Smart Elicitation**: The server asks for missing information instead of failing
- **User-Friendly**: Offers helpful options and confirmations

## Installation

1. Install dependencies:
```bash
npm install
```

2. Make the script executable (optional):
```bash
chmod +x index.js
```

## Quick Start - Demo with MCP Inspector

The easiest way to demo and test this MCP server is with the MCP Inspector.

### Option 1: Use the Demo Script

```bash
./demo.sh
```

### Option 2: Run Directly

```bash
npm run inspector
```

This will:
1. Launch the MCP Inspector in your default browser
2. Connect to your MCP server automatically
3. Let you interactively test the elicitation flow

### Using the Inspector

Once the inspector opens in your browser:

1. **View Available Tools**: Click on "Tools" in the left sidebar to see `create_file` and `delete_file`

2. **Test create_file elicitation**:
   - Click on `create_file` tool
   - Call it with no parameters: `{}`
   - You'll see the elicitation response asking for `filename`
   - Call it again with `{"filename": "test.txt"}`
   - You'll see it ask for `content`
   - Continue adding parameters one by one until the file is created

3. **Test delete_file elicitation**:
   - Click on `delete_file` tool
   - Call it with no parameters: `{}`
   - You'll see the elicitation response asking for `file_path`
   - Add the file path, then you'll be asked for `confirm_deletion`
   - Set `confirm_deletion` to `true` to complete the deletion

The Inspector lets you see the full elicitation flow with all the `_meta.parameterElicitation` data!

**📖 For detailed step-by-step demo instructions, see [DEMO_GUIDE.md](DEMO_GUIDE.md)**

## Configuration for Claude Desktop

Add this to your Claude Desktop configuration file:

**macOS**: `~/Library/Application Support/Claude/claude_desktop_config.json`
**Windows**: `%APPDATA%/Claude/claude_desktop_config.json`

```json
{
  "mcpServers": {
    "filesystem": {
      "command": "/Users/nitinkhanna/.nvm/versions/node/v24.9.0/bin/node",
      "args": [
        "/Users/nitinkhanna/Documents/projects-local/mcp-elicitation-fs-example/index.js"
      ]
    }
  }
}
```

**Note**: Use the full path to Node.js v16+ (this example uses v24.9.0). Run `which node` to find your Node.js path.

## Usage

### Create a File

The server will ask you for information one step at a time:
1. **Filename**: What to name the file
2. **Content**: What content to write
3. **Location**: Choose between:
   - `documents` - Creates in your Documents folder
   - `custom` - Specify a custom directory path
4. **Custom Path** (if custom location): Directory path
5. **Confirmation**:
   - **If file doesn't exist**: Confirm creation
   - **If file exists**: Choose to append to existing file

Example conversation (new file):
```
User: Create a file
Claude: Please provide a filename for the file to create (e.g., 'myfile.txt')

User: test.txt
Claude: Please provide the content you'd like to write to the file

User: Hello World
Claude: Would you like to create the file in your Documents folder, or specify a custom location?

User: Documents
Claude: The file '/Users/username/Documents/test.txt' will be created. Do you want to proceed?

User: Yes, create it
Claude: Successfully created file: /Users/username/Documents/test.txt
```

Example conversation (existing file):
```
User: Create a file
Claude: Please provide a filename for the file to create (e.g., 'myfile.txt')

User: existing-file.txt
Claude: Please provide the content you'd like to write to the file

User: Additional content
Claude: Would you like to create the file in your Documents folder, or specify a custom location?

User: Documents
Claude: The file '/Users/username/Documents/existing-file.txt' already exists. Do you want to append the content to it?

User: Yes, append it
Claude: Successfully appended content to file: /Users/username/Documents/existing-file.txt
```

### Delete a File

The server will ask for information one step at a time:
1. Ask for the file path (absolute or relative)
2. Check if the file exists
3. **If file exists**: Ask for confirmation before deleting
4. **If file doesn't exist**: Ask for acknowledgement

Example conversation (file exists):
```
User: Delete a file
Claude: Please provide the path to the file you want to delete (absolute or relative path with filename)

User: ~/Documents/test.txt
Claude: The file '/Users/username/Documents/test.txt' exists. Do you want to delete it?

User: Yes, confirm deletion
Claude: Successfully deleted file: /Users/username/Documents/test.txt
```

Example conversation (file doesn't exist):
```
User: Delete a file
Claude: Please provide the path to the file you want to delete (absolute or relative path with filename)

User: ~/Documents/missing-file.txt
Claude: The file '/Users/username/Documents/missing-file.txt' does not exist. Would you like to acknowledge this?

User: Yes, I understand
Claude: Acknowledged: File '/Users/username/Documents/missing-file.txt' does not exist. No action taken.
```

## Tools

### create_file

Creates a new file with specified content, or appends to an existing file.

**Parameters:**
- `filename` (string): Name of the file to create
- `content` (string): Content to write to the file
- `location` (string): "documents" or "custom"
- `custom_path` (string): Custom directory path if location is "custom"
- `confirm_creation` (boolean): Must be true to confirm creating a new file (when file doesn't exist)
- `confirm_append` (boolean): Must be true to confirm appending to existing file (when file exists)

### delete_file

Deletes a specified file after confirmation, or acknowledges if the file doesn't exist.

**Parameters:**
- `file_path` (string): Absolute or relative path to the file
- `confirm_deletion` (boolean): Must be true to confirm deletion (when file exists)
- `acknowledge_not_found` (boolean): Must be true to acknowledge the file wasn't found (when file doesn't exist)

## Testing

### Manual Testing with MCP Inspector

Use the npm script for easy access:

```bash
npm run inspector
```

Or run it directly:

```bash
npx @modelcontextprotocol/inspector node index.js
```

### Automated Tests

Run the unit tests to verify elicitation behavior:

```bash
npm test
```

The tests verify:
- One-parameter-at-a-time elicitation
- Correct parameter ordering
- Proper inclusion of Decline/Cancel actions
- File creation and deletion functionality

## Important Note About Elicitation Support

This server implements the **MCP Elicitation** specification, which allows servers to request missing parameters interactively.

**Current Status:**
- ✅ **MCP Inspector**: Full elicitation support - you can see and test the complete flow
- ⏳ **Claude Desktop**: Elicitation not yet supported (as of October 2025) - feature requests are open
- ✅ **Server Code**: Fully implements the elicitation spec and is ready for when clients add support

When Claude Desktop adds elicitation support, the interactive parameter collection will work automatically!

## License

MIT
