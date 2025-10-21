# MCP Inspector Demo Guide

This guide walks you through demoing the elicitation feature using the MCP Inspector.

## Starting the Demo

```bash
./demo.sh
```

or

```bash
npm run inspector
```

The MCP Inspector will open in your browser automatically.

## Demo Steps

### 1. View Server Capabilities

In the Inspector UI:
- You'll see the server information displayed
- Check the **Capabilities** section - it should show `elicitation: {}`
- This indicates the server supports parameter elicitation

### 2. List Available Tools

- Click on **"Tools"** in the left sidebar
- You should see two tools:
  - `create_file` - Creates a new file with specified content
  - `delete_file` - Deletes a specified file after confirmation

### 3. Demo create_file Elicitation Flow

Click on the `create_file` tool and follow this sequence:

#### Step 1: Call with no parameters
```json
{}
```

**Response:**
```json
{
  "content": [
    {
      "type": "text",
      "text": "Please provide a filename for the file to create (e.g., 'myfile.txt')"
    }
  ],
  "_meta": {
    "parameterElicitation": {
      "missingParameters": [
        {
          "name": "filename",
          "reason": "Please provide a filename for the file to create (e.g., 'myfile.txt')"
        }
      ],
      "actions": [
        {"type": "decline", "label": "Decline"},
        {"type": "cancel", "label": "Cancel"}
      ]
    }
  }
}
```

**Key Points:**
- ✅ Only ONE missing parameter (`filename`)
- ✅ Includes Decline and Cancel actions
- ✅ Clear, user-friendly message

#### Step 2: Call with filename only
```json
{
  "filename": "demo-test.txt"
}
```

**Response:**
```json
{
  "content": [
    {
      "type": "text",
      "text": "Please provide the content you'd like to write to the file"
    }
  ],
  "_meta": {
    "parameterElicitation": {
      "missingParameters": [
        {
          "name": "content",
          "reason": "Please provide the content you'd like to write to the file"
        }
      ],
      "actions": [
        {"type": "decline", "label": "Decline"},
        {"type": "cancel", "label": "Cancel"}
      ]
    }
  }
}
```

**Key Points:**
- ✅ Now asks for `content` parameter
- ✅ Still only ONE parameter at a time

#### Step 3: Call with filename and content
```json
{
  "filename": "demo-test.txt",
  "content": "Hello from MCP Elicitation demo!"
}
```

**Response:**
```json
{
  "content": [
    {
      "type": "text",
      "text": "Would you like to create the file in your Documents folder, or specify a custom location? Please choose 'documents' or 'custom'"
    }
  ],
  "_meta": {
    "parameterElicitation": {
      "missingParameters": [
        {
          "name": "location",
          "reason": "Would you like to create the file in your Documents folder, or specify a custom location? Please choose 'documents' or 'custom'"
        }
      ],
      "actions": [
        {"type": "decline", "label": "Decline"},
        {"type": "cancel", "label": "Cancel"}
      ]
    }
  }
}
```

**Key Points:**
- ✅ Now asks for `location` parameter
- ✅ Provides helpful guidance (documents vs custom)

#### Step 4: Call with all required parameters (new file)
```json
{
  "filename": "demo-test.txt",
  "content": "Hello from MCP Elicitation demo!",
  "location": "documents"
}
```

**Response:**
```json
{
  "content": [
    {
      "type": "text",
      "text": "The file '/Users/username/Documents/demo-test.txt' will be created. Do you want to proceed?"
    }
  ],
  "_meta": {
    "parameterElicitation": {
      "missingParameters": [
        {
          "name": "confirm_creation",
          "reason": "Confirm creation of new file '/Users/username/Documents/demo-test.txt'"
        }
      ],
      "actions": [
        {"type": "decline", "label": "Decline"},
        {"type": "cancel", "label": "Cancel"}
      ]
    }
  }
}
```

**Key Points:**
- ✅ Server checked and file doesn't exist yet
- ✅ Asks for creation confirmation
- ✅ Shows full path that will be created

#### Step 5a: Confirm creation (new file)
```json
{
  "filename": "demo-test.txt",
  "content": "Hello from MCP Elicitation demo!",
  "location": "documents",
  "confirm_creation": true
}
```

**Response:**
```json
{
  "content": [
    {
      "type": "text",
      "text": "Successfully created file: /Users/username/Documents/demo-test.txt"
    }
  ]
}
```

**Key Points:**
- ✅ No elicitation metadata - operation completed!
- ✅ File was successfully created
- ✅ Full path is shown for confirmation

#### Step 4-5b: Append to existing file

If the file already exists, the flow changes:

**Step 4b Response:**
```json
{
  "content": [
    {
      "type": "text",
      "text": "The file '/Users/username/Documents/demo-test.txt' already exists. Do you want to append the content to it?"
    }
  ],
  "_meta": {
    "parameterElicitation": {
      "missingParameters": [
        {
          "name": "confirm_append",
          "reason": "Confirm appending content to existing file '/Users/username/Documents/demo-test.txt'"
        }
      ],
      "actions": [
        {"type": "decline", "label": "Decline"},
        {"type": "cancel", "label": "Cancel"}
      ]
    }
  }
}
```

**Step 5b: Confirm append**
```json
{
  "filename": "demo-test.txt",
  "content": " More content!",
  "location": "documents",
  "confirm_append": true
}
```

**Response:**
```json
{
  "content": [
    {
      "type": "text",
      "text": "Successfully appended content to file: /Users/username/Documents/demo-test.txt"
    }
  ]
}
```

**Key Points:**
- ✅ Prevents accidental file overwriting
- ✅ User explicitly chooses to append
- ✅ Clear confirmation message

### 4. Demo delete_file Elicitation Flow

Click on the `delete_file` tool and follow this sequence:

#### Step 1: Call with no parameters
```json
{}
```

**Response:**
```json
{
  "content": [
    {
      "type": "text",
      "text": "Please provide the path to the file you want to delete (absolute or relative path with filename)"
    }
  ],
  "_meta": {
    "parameterElicitation": {
      "missingParameters": [
        {
          "name": "file_path",
          "reason": "Please provide the path to the file you want to delete (absolute or relative path with filename)"
        }
      ],
      "actions": [
        {"type": "decline", "label": "Decline"},
        {"type": "cancel", "label": "Cancel"}
      ]
    }
  }
}
```

#### Step 2a: Call with file_path (file exists)
```json
{
  "file_path": "~/Documents/demo-test.txt"
}
```

**Response:**
```json
{
  "content": [
    {
      "type": "text",
      "text": "The file '/Users/username/Documents/demo-test.txt' exists. Do you want to delete it?"
    }
  ],
  "_meta": {
    "parameterElicitation": {
      "missingParameters": [
        {
          "name": "confirm_deletion",
          "reason": "Confirm deletion of '/Users/username/Documents/demo-test.txt'"
        }
      ],
      "actions": [
        {"type": "decline", "label": "Decline"},
        {"type": "cancel", "label": "Cancel"}
      ]
    }
  }
}
```

**Key Points:**
- ✅ Server verified file exists
- ✅ Shows full resolved path for confirmation
- ✅ Clear confirmation request with Decline/Cancel buttons

#### Step 2b: Call with file_path (file doesn't exist)
```json
{
  "file_path": "~/Documents/non-existent-file.txt"
}
```

**Response:**
```json
{
  "content": [
    {
      "type": "text",
      "text": "The file '/Users/username/Documents/non-existent-file.txt' does not exist. Would you like to acknowledge this?"
    }
  ],
  "_meta": {
    "parameterElicitation": {
      "missingParameters": [
        {
          "name": "acknowledge_not_found",
          "reason": "Acknowledge that file '/Users/username/Documents/non-existent-file.txt' was not found"
        }
      ],
      "actions": [
        {"type": "decline", "label": "Decline"},
        {"type": "cancel", "label": "Cancel"}
      ]
    }
  }
}
```

**Key Points:**
- ✅ Server checked and file doesn't exist
- ✅ Asks user to acknowledge instead of showing error
- ✅ User can decline or cancel the operation

#### Step 3a: Call with confirmation (delete existing file)
```json
{
  "file_path": "~/Documents/demo-test.txt",
  "confirm_deletion": true
}
```

**Response:**
```json
{
  "content": [
    {
      "type": "text",
      "text": "Successfully deleted file: /Users/username/Documents/demo-test.txt"
    }
  ]
}
```

**Key Points:**
- ✅ File was successfully deleted
- ✅ Confirmation message provided
- ✅ No elicitation metadata - operation completed

#### Step 3b: Call with acknowledgement (non-existent file)
```json
{
  "file_path": "~/Documents/non-existent-file.txt",
  "acknowledge_not_found": true
}
```

**Response:**
```json
{
  "content": [
    {
      "type": "text",
      "text": "Acknowledged: File '/Users/username/Documents/non-existent-file.txt' does not exist. No action taken."
    }
  ]
}
```

**Key Points:**
- ✅ User acknowledged the file doesn't exist
- ✅ Clear message that no action was taken
- ✅ No elicitation metadata - operation completed gracefully

## What Makes This Demo Special

### One Parameter at a Time
- The server **never** asks for multiple parameters simultaneously
- Each elicitation response contains exactly **one** missing parameter
- This creates a natural, conversational flow

### User-Friendly Actions
- Every elicitation includes **Decline** and **Cancel** buttons
- Users can abort the operation at any step
- Non-destructive UX design

### Intelligent Validation
- `delete_file` checks if the file exists before asking for confirmation
- Returns helpful error messages if file not found
- Shows resolved absolute paths for clarity

### MCP Spec Compliant
- Follows the MCP Elicitation specification
- Uses proper `_meta.parameterElicitation` structure
- Includes all required fields: `missingParameters` and `actions`

## Future: Claude Desktop Integration

Once Claude Desktop adds elicitation support, this same code will work automatically:
- Users will see interactive forms instead of JSON
- The Decline/Cancel buttons will be clickable
- The conversation flow will be natural and guided

The demo in the MCP Inspector shows exactly how it will work!
