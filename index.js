#!/usr/bin/env node

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { promises as fs } from "fs";
import path from "path";
import { homedir } from "os";

const server = new Server(
  {
    name: "filesystem-operations",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
      elicitation: {},
    },
  }
);

// Helper function to resolve paths
function resolvePath(filePath) {
  if (path.isAbsolute(filePath)) {
    return filePath;
  }
  return path.resolve(process.cwd(), filePath);
}

// List available tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "create_file",
        description: "Creates a new file with specified content. Can create in Documents folder or a custom location.",
        inputSchema: {
          type: "object",
          properties: {
            filename: {
              type: "string",
              description: "The name of the file to create (e.g., 'myfile.txt')",
            },
            content: {
              type: "string",
              description: "The content to write to the file",
            },
            location: {
              type: "string",
              description: "Where to create the file. Use 'documents' for Documents folder, or provide an absolute/relative path",
              enum: ["documents", "custom"],
            },
            custom_path: {
              type: "string",
              description: "Custom directory path (absolute or relative) if location is 'custom'",
            },
            confirm_creation: {
              type: "boolean",
              description: "Must be set to true to confirm creating a new file",
            },
            confirm_append: {
              type: "boolean",
              description: "Must be set to true to confirm appending to an existing file",
            },
          },
          required: [],
        },
      },
      {
        name: "delete_file",
        description: "Deletes a specified file after confirmation",
        inputSchema: {
          type: "object",
          properties: {
            file_path: {
              type: "string",
              description: "Absolute or relative path to the file to delete",
            },
            confirm_deletion: {
              type: "boolean",
              description: "Must be set to true to confirm file deletion",
            },
            acknowledge_not_found: {
              type: "boolean",
              description: "Must be set to true to acknowledge the file was not found",
            },
          },
          required: [],
        },
      },
    ],
  };
});

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args = {} } = request.params;

  try {
    if (name === "create_file") {
      // Elicit filename if missing
      if (!args.filename) {
        try {
          const result = await server.elicitInput({
            message: "Please provide a filename for the file to create (e.g., 'myfile.txt')",
            requestedSchema: {
              type: "object",
              properties: {
                filename: {
                  type: "string",
                  description: "Name of the file to create"
                }
              },
              required: ["filename"]
            }
          }, { timeout: 30000 });

          if (result.action !== "accept" || !result.content) {
            return {
              content: [{
                type: "text",
                text: `File creation ${result.action}d by user`
              }]
            };
          }

          args.filename = result.content.filename;
        } catch (error) {
          return {
            content: [{
              type: "text",
              text: `Elicitation error: ${error.message}`
            }],
            isError: true
          };
        }
      }

      // Elicit location if missing (ask before content based on user's flow)
      if (!args.location) {
        try {
          const result = await server.elicitInput({
            message: "Would you like to create the file in your Documents folder, or provide a full path?",
            requestedSchema: {
              type: "object",
              properties: {
                location: {
                  type: "string",
                  enum: ["documents", "custom"],
                  description: "Choose 'documents' for Documents folder or 'custom' for full path"
                }
              },
              required: ["location"]
            }
          }, { timeout: 30000 });

          if (result.action !== "accept" || !result.content) {
            return {
              content: [{
                type: "text",
                text: `File creation ${result.action}d by user`
              }]
            };
          }

          args.location = result.content.location;
        } catch (error) {
          return {
            content: [{
              type: "text",
              text: `Elicitation error: ${error.message}`
            }],
            isError: true
          };
        }
      }

      // Elicit custom_path if location is custom
      if (args.location === "custom" && !args.custom_path) {
        try {
          const result = await server.elicitInput({
            message: "Please provide the full directory path where you'd like to create the file",
            requestedSchema: {
              type: "object",
              properties: {
                custom_path: {
                  type: "string",
                  description: "Full directory path (absolute or relative)"
                }
              },
              required: ["custom_path"]
            }
          }, { timeout: 30000 });

          if (result.action !== "accept" || !result.content) {
            return {
              content: [{
                type: "text",
                text: `File creation ${result.action}d by user`
              }]
            };
          }

          args.custom_path = result.content.custom_path;
        } catch (error) {
          return {
            content: [{
              type: "text",
              text: `Elicitation error: ${error.message}`
            }],
            isError: true
          };
        }
      }

      // Determine the target directory
      let targetDir;
      if (args.location === "documents") {
        targetDir = path.join(homedir(), "Documents");
      } else {
        targetDir = resolvePath(args.custom_path);
      }

      // Ensure directory exists
      await fs.mkdir(targetDir, { recursive: true });

      // Create the full file path
      const fullPath = path.join(targetDir, args.filename);

      // Check if file already exists
      let fileExists = false;
      try {
        await fs.access(fullPath);
        fileExists = true;
      } catch (error) {
        fileExists = false;
      }

      // If file exists, ask if user wants to append (with button)
      if (fileExists && !args.confirm_append) {
        try {
          const result = await server.elicitInput({
            message: `The file '${fullPath}' already exists. Do you want to append content to it?`,
            requestedSchema: {
              type: "object",
              properties: {
                confirm_append: {
                  type: "boolean",
                  description: "Confirm appending to existing file"
                }
              },
              required: ["confirm_append"]
            }
          }, { timeout: 30000 });

          if (result.action !== "accept" || !result.content) {
            return {
              content: [{
                type: "text",
                text: `File append operation ${result.action}d by user`
              }]
            };
          }

          args.confirm_append = result.content.confirm_append;

          if (!args.confirm_append) {
            return {
              content: [{
                type: "text",
                text: "File append declined. Operation cancelled."
              }]
            };
          }
        } catch (error) {
          return {
            content: [{
              type: "text",
              text: `Elicitation error: ${error.message}`
            }],
            isError: true
          };
        }
      }

      // Now ask for content (for both new files and appending to existing files)
      if (!args.content) {
        try {
          const result = await server.elicitInput({
            message: fileExists
              ? "Please provide the content you'd like to append to the file"
              : "Please provide the content you'd like to write to the file",
            requestedSchema: {
              type: "object",
              properties: {
                content: {
                  type: "string",
                  description: "Content to write to the file"
                }
              },
              required: ["content"]
            }
          }, { timeout: 30000 });

          if (result.action !== "accept" || !result.content) {
            return {
              content: [{
                type: "text",
                text: `File creation ${result.action}d by user`
              }]
            };
          }

          args.content = result.content.content;
        } catch (error) {
          return {
            content: [{
              type: "text",
              text: `Elicitation error: ${error.message}`
            }],
            isError: true
          };
        }
      }

      // If file doesn't exist, ask for confirmation to create (with button)
      if (!fileExists && !args.confirm_creation) {
        try {
          const result = await server.elicitInput({
            message: `The file '${fullPath}' will be created. Do you want to proceed?`,
            requestedSchema: {
              type: "object",
              properties: {
                confirm_creation: {
                  type: "boolean",
                  description: "Confirm creation of new file"
                }
              },
              required: ["confirm_creation"]
            }
          }, { timeout: 30000 });

          if (result.action !== "accept" || !result.content) {
            return {
              content: [{
                type: "text",
                text: `File creation ${result.action}d by user`
              }]
            };
          }

          args.confirm_creation = result.content.confirm_creation;

          if (!args.confirm_creation) {
            return {
              content: [{
                type: "text",
                text: "File creation declined. Operation cancelled."
              }]
            };
          }
        } catch (error) {
          return {
            content: [{
              type: "text",
              text: `Elicitation error: ${error.message}`
            }],
            isError: true
          };
        }
      }

      // If file exists and user confirmed append, append to the file
      if (fileExists && args.confirm_append) {
        await fs.appendFile(fullPath, args.content, "utf8");
        return {
          content: [
            {
              type: "text",
              text: `Successfully appended content to file: ${fullPath}`,
            },
          ],
        };
      }

      // If file doesn't exist and user confirmed creation, create the file
      if (!fileExists && args.confirm_creation) {
        await fs.writeFile(fullPath, args.content, "utf8");
        return {
          content: [
            {
              type: "text",
              text: `Successfully created file: ${fullPath}`,
            },
          ],
        };
      }

      // This shouldn't be reached, but just in case
      return {
        content: [
          {
            type: "text",
            text: "Unexpected state in file creation",
          },
        ],
        isError: true,
      };
    }

    if (name === "delete_file") {
      // Elicit file_path if missing
      if (!args.file_path) {
        try {
          const result = await server.elicitInput({
            message: "Please provide the path to the file you want to delete (absolute or relative path with filename)",
            requestedSchema: {
              type: "object",
              properties: {
                file_path: {
                  type: "string",
                  description: "Path to the file to delete"
                }
              },
              required: ["file_path"]
            }
          }, { timeout: 30000 });

          if (result.action !== "accept" || !result.content) {
            return {
              content: [{
                type: "text",
                text: `File deletion ${result.action}d by user`
              }]
            };
          }

          args.file_path = result.content.file_path;
        } catch (error) {
          return {
            content: [{
              type: "text",
              text: `Elicitation error: ${error.message}`
            }],
            isError: true
          };
        }
      }

      // Check if the file exists first
      const resolvedPath = resolvePath(args.file_path);
      let fileExists = false;
      try {
        await fs.access(resolvedPath);
        fileExists = true;
      } catch (error) {
        fileExists = false;
      }

      // If file exists, ask for deletion confirmation (with button)
      if (fileExists && !args.confirm_deletion) {
        try {
          const result = await server.elicitInput({
            message: `The file '${resolvedPath}' exists. Do you want to delete it?`,
            requestedSchema: {
              type: "object",
              properties: {
                confirm_deletion: {
                  type: "boolean",
                  description: "Confirm deletion of file"
                }
              },
              required: ["confirm_deletion"]
            }
          }, { timeout: 30000 });

          if (result.action !== "accept" || !result.content) {
            return {
              content: [{
                type: "text",
                text: `File deletion ${result.action}d by user`
              }]
            };
          }

          args.confirm_deletion = result.content.confirm_deletion;

          if (!args.confirm_deletion) {
            return {
              content: [{
                type: "text",
                text: "File deletion declined. Operation cancelled."
              }]
            };
          }
        } catch (error) {
          return {
            content: [{
              type: "text",
              text: `Elicitation error: ${error.message}`
            }],
            isError: true
          };
        }
      }

      // If file doesn't exist, ask for acknowledgement (with button)
      if (!fileExists && !args.acknowledge_not_found) {
        try {
          const result = await server.elicitInput({
            message: `The file '${resolvedPath}' does not exist. Would you like to acknowledge this?`,
            requestedSchema: {
              type: "object",
              properties: {
                acknowledge_not_found: {
                  type: "boolean",
                  description: "Acknowledge that file was not found"
                }
              },
              required: ["acknowledge_not_found"]
            }
          }, { timeout: 30000 });

          if (result.action !== "accept" || !result.content) {
            return {
              content: [{
                type: "text",
                text: `File deletion acknowledgement ${result.action}d by user`
              }]
            };
          }

          args.acknowledge_not_found = result.content.acknowledge_not_found;
        } catch (error) {
          return {
            content: [{
              type: "text",
              text: `Elicitation error: ${error.message}`
            }],
            isError: true
          };
        }
      }

      // If file doesn't exist but user acknowledged, return message
      if (!fileExists && args.acknowledge_not_found) {
        return {
          content: [
            {
              type: "text",
              text: `Acknowledged: File '${resolvedPath}' does not exist. No action taken.`,
            },
          ],
        };
      }

      // If we reach here, file exists and user confirmed deletion
      await fs.unlink(resolvedPath);

      return {
        content: [
          {
            type: "text",
            text: `Successfully deleted file: ${resolvedPath}`,
          },
        ],
      };
    }

    return {
      content: [
        {
          type: "text",
          text: `Unknown tool: ${name}`,
        },
      ],
      isError: true,
    };
  } catch (error) {
    return {
      content: [
        {
          type: "text",
          text: `Error: ${error.message}`,
        },
      ],
      isError: true,
    };
  }
});

// Start the server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
