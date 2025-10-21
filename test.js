import { describe, it } from "node:test";
import assert from "node:assert";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { promises as fs } from "fs";
import path from "path";
import { homedir } from "os";

// Helper function to resolve paths (copied from index.js)
function resolvePath(filePath) {
  if (path.isAbsolute(filePath)) {
    return filePath;
  }
  return path.resolve(process.cwd(), filePath);
}

// Create a test server instance
function createTestServer() {
  const server = new Server(
    {
      name: "filesystem-operations-test",
      version: "1.0.0",
    },
    {
      capabilities: {
        tools: {},
        elicitation: {},
      },
    }
  );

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
            },
            required: [],
          },
        },
      ],
    };
  });

  // Handle tool calls (copied from index.js)
  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args = {} } = request.params;

    try {
      if (name === "create_file") {
        // Check for missing required information - one at a time
        if (!args.filename) {
          return {
            content: [
              {
                type: "text",
                text: "Please provide a filename for the file to create (e.g., 'myfile.txt')",
              },
            ],
            _meta: {
              parameterElicitation: {
                missingParameters: [
                  {
                    name: "filename",
                    reason: "Please provide a filename for the file to create (e.g., 'myfile.txt')",
                  },
                ],
                actions: [
                  {
                    type: "decline",
                    label: "Decline",
                  },
                  {
                    type: "cancel",
                    label: "Cancel",
                  },
                ],
              },
            },
          };
        }

        if (!args.content) {
          return {
            content: [
              {
                type: "text",
                text: "Please provide the content you'd like to write to the file",
              },
            ],
            _meta: {
              parameterElicitation: {
                missingParameters: [
                  {
                    name: "content",
                    reason: "Please provide the content you'd like to write to the file",
                  },
                ],
                actions: [
                  {
                    type: "decline",
                    label: "Decline",
                  },
                  {
                    type: "cancel",
                    label: "Cancel",
                  },
                ],
              },
            },
          };
        }

        if (!args.location) {
          return {
            content: [
              {
                type: "text",
                text: "Would you like to create the file in your Documents folder, or specify a custom location? Please choose 'documents' or 'custom'",
              },
            ],
            _meta: {
              parameterElicitation: {
                missingParameters: [
                  {
                    name: "location",
                    reason: "Would you like to create the file in your Documents folder, or specify a custom location? Please choose 'documents' or 'custom'",
                  },
                ],
                actions: [
                  {
                    type: "decline",
                    label: "Decline",
                  },
                  {
                    type: "cancel",
                    label: "Cancel",
                  },
                ],
              },
            },
          };
        }

        if (args.location === "custom" && !args.custom_path) {
          return {
            content: [
              {
                type: "text",
                text: "Please provide the directory path where you'd like to create the file",
              },
            ],
            _meta: {
              parameterElicitation: {
                missingParameters: [
                  {
                    name: "custom_path",
                    reason: "Please provide the directory path where you'd like to create the file",
                  },
                ],
                actions: [
                  {
                    type: "decline",
                    label: "Decline",
                  },
                  {
                    type: "cancel",
                    label: "Cancel",
                  },
                ],
              },
            },
          };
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

        // Write the file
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

      if (name === "delete_file") {
        // Check for missing required information - one at a time
        if (!args.file_path) {
          return {
            content: [
              {
                type: "text",
                text: "Please provide the path to the file you want to delete (absolute or relative path with filename)",
              },
            ],
            _meta: {
              parameterElicitation: {
                missingParameters: [
                  {
                    name: "file_path",
                    reason: "Please provide the path to the file you want to delete (absolute or relative path with filename)",
                  },
                ],
                actions: [
                  {
                    type: "decline",
                    label: "Decline",
                  },
                  {
                    type: "cancel",
                    label: "Cancel",
                  },
                ],
              },
            },
          };
        }

        if (!args.confirm_deletion) {
          // Check if the file exists to provide better context
          const resolvedPath = resolvePath(args.file_path);
          try {
            await fs.access(resolvedPath);
            return {
              content: [
                {
                  type: "text",
                  text: `Are you sure you want to delete the file '${resolvedPath}'? Please confirm by setting confirm_deletion to true`,
                },
              ],
              _meta: {
                parameterElicitation: {
                  missingParameters: [
                    {
                      name: "confirm_deletion",
                      reason: `Are you sure you want to delete the file '${resolvedPath}'? Please confirm by setting confirm_deletion to true`,
                    },
                  ],
                  actions: [
                    {
                      type: "decline",
                      label: "Decline",
                    },
                    {
                      type: "cancel",
                      label: "Cancel",
                    },
                  ],
                },
              },
            };
          } catch (error) {
            return {
              content: [
                {
                  type: "text",
                  text: `Error: File not found at '${resolvedPath}'`,
                },
              ],
              isError: true,
            };
          }
        }

        // Resolve the file path
        const resolvedPath = resolvePath(args.file_path);

        // Delete the file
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

  return server;
}

// Simulate the tool call handler logic directly
async function callTool(toolName, args = {}) {
  try {
    if (toolName === "create_file") {
      // Check for missing required information - one at a time
      if (!args.filename) {
        return {
          content: [
            {
              type: "text",
              text: "Please provide a filename for the file to create (e.g., 'myfile.txt')",
            },
          ],
          _meta: {
            parameterElicitation: {
              missingParameters: [
                {
                  name: "filename",
                  reason: "Please provide a filename for the file to create (e.g., 'myfile.txt')",
                },
              ],
              actions: [
                {
                  type: "decline",
                  label: "Decline",
                },
                {
                  type: "cancel",
                  label: "Cancel",
                },
              ],
            },
          },
        };
      }

      if (!args.content) {
        return {
          content: [
            {
              type: "text",
              text: "Please provide the content you'd like to write to the file",
            },
          ],
          _meta: {
            parameterElicitation: {
              missingParameters: [
                {
                  name: "content",
                  reason: "Please provide the content you'd like to write to the file",
                },
              ],
              actions: [
                {
                  type: "decline",
                  label: "Decline",
                },
                {
                  type: "cancel",
                  label: "Cancel",
                },
              ],
            },
          },
        };
      }

      if (!args.location) {
        return {
          content: [
            {
              type: "text",
              text: "Would you like to create the file in your Documents folder, or specify a custom location? Please choose 'documents' or 'custom'",
            },
          ],
          _meta: {
            parameterElicitation: {
              missingParameters: [
                {
                  name: "location",
                  reason: "Would you like to create the file in your Documents folder, or specify a custom location? Please choose 'documents' or 'custom'",
                },
              ],
              actions: [
                {
                  type: "decline",
                  label: "Decline",
                },
                {
                  type: "cancel",
                  label: "Cancel",
                },
              ],
            },
          },
        };
      }

      if (args.location === "custom" && !args.custom_path) {
        return {
          content: [
            {
              type: "text",
              text: "Please provide the directory path where you'd like to create the file",
            },
          ],
          _meta: {
            parameterElicitation: {
              missingParameters: [
                {
                  name: "custom_path",
                  reason: "Please provide the directory path where you'd like to create the file",
                },
              ],
              actions: [
                {
                  type: "decline",
                  label: "Decline",
                },
                {
                  type: "cancel",
                  label: "Cancel",
                },
              ],
            },
          },
        };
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

      // If file exists, ask if user wants to append
      if (fileExists && !args.confirm_append) {
        return {
          content: [
            {
              type: "text",
              text: `The file '${fullPath}' already exists. Do you want to append the content to it?`,
            },
          ],
          _meta: {
            parameterElicitation: {
              missingParameters: [
                {
                  name: "confirm_append",
                  reason: `Confirm appending content to existing file '${fullPath}'`,
                },
              ],
              actions: [
                {
                  type: "decline",
                  label: "Decline",
                },
                {
                  type: "cancel",
                  label: "Cancel",
                },
              ],
            },
          },
        };
      }

      // If file doesn't exist, ask for confirmation to create
      if (!fileExists && !args.confirm_creation) {
        return {
          content: [
            {
              type: "text",
              text: `The file '${fullPath}' will be created. Do you want to proceed?`,
            },
          ],
          _meta: {
            parameterElicitation: {
              missingParameters: [
                {
                  name: "confirm_creation",
                  reason: `Confirm creation of new file '${fullPath}'`,
                },
              ],
              actions: [
                {
                  type: "decline",
                  label: "Decline",
                },
                {
                  type: "cancel",
                  label: "Cancel",
                },
              ],
            },
          },
        };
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

    if (toolName === "delete_file") {
      // Check for missing required information - one at a time
      if (!args.file_path) {
        return {
          content: [
            {
              type: "text",
              text: "Please provide the path to the file you want to delete (absolute or relative path with filename)",
            },
          ],
          _meta: {
            parameterElicitation: {
              missingParameters: [
                {
                  name: "file_path",
                  reason: "Please provide the path to the file you want to delete (absolute or relative path with filename)",
                },
              ],
              actions: [
                {
                  type: "decline",
                  label: "Decline",
                },
                {
                  type: "cancel",
                  label: "Cancel",
                },
              ],
            },
          },
        };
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

      // If file exists, ask for deletion confirmation
      if (fileExists && !args.confirm_deletion) {
        return {
          content: [
            {
              type: "text",
              text: `The file '${resolvedPath}' exists. Do you want to delete it?`,
            },
          ],
          _meta: {
            parameterElicitation: {
              missingParameters: [
                {
                  name: "confirm_deletion",
                  reason: `Confirm deletion of '${resolvedPath}'`,
                },
              ],
              actions: [
                {
                  type: "decline",
                  label: "Decline",
                },
                {
                  type: "cancel",
                  label: "Cancel",
                },
              ],
            },
          },
        };
      }

      // If file doesn't exist, ask for acknowledgement
      if (!fileExists && !args.acknowledge_not_found) {
        return {
          content: [
            {
              type: "text",
              text: `The file '${resolvedPath}' does not exist. Would you like to acknowledge this?`,
            },
          ],
          _meta: {
            parameterElicitation: {
              missingParameters: [
                {
                  name: "acknowledge_not_found",
                  reason: `Acknowledge that file '${resolvedPath}' was not found`,
                },
              ],
              actions: [
                {
                  type: "decline",
                  label: "Decline",
                },
                {
                  type: "cancel",
                  label: "Cancel",
                },
              ],
            },
          },
        };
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
          text: `Unknown tool: ${toolName}`,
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
}

describe("MCP Elicitation Tests", () => {
  describe("create_file tool", () => {
    it("should ask for filename first when no parameters provided", async () => {
      const result = await callTool("create_file", {});

      assert.ok(result._meta?.parameterElicitation, "Should have elicitation metadata");
      assert.strictEqual(
        result._meta.parameterElicitation.missingParameters.length,
        1,
        "Should only ask for ONE parameter at a time"
      );
      assert.strictEqual(
        result._meta.parameterElicitation.missingParameters[0].name,
        "filename",
        "First missing parameter should be filename"
      );
      assert.ok(result._meta.parameterElicitation.actions, "Should have actions");
      assert.strictEqual(
        result._meta.parameterElicitation.actions.length,
        2,
        "Should have 2 actions (Decline and Cancel)"
      );
    });

    it("should ask for content second when only filename provided", async () => {
      const result = await callTool("create_file", {
        filename: "test.txt",
      });

      assert.ok(result._meta?.parameterElicitation, "Should have elicitation metadata");
      assert.strictEqual(
        result._meta.parameterElicitation.missingParameters.length,
        1,
        "Should only ask for ONE parameter at a time"
      );
      assert.strictEqual(
        result._meta.parameterElicitation.missingParameters[0].name,
        "content",
        "Second missing parameter should be content"
      );
    });

    it("should ask for location third when filename and content provided", async () => {
      const result = await callTool("create_file", {
        filename: "test.txt",
        content: "Hello World",
      });

      assert.ok(result._meta?.parameterElicitation, "Should have elicitation metadata");
      assert.strictEqual(
        result._meta.parameterElicitation.missingParameters.length,
        1,
        "Should only ask for ONE parameter at a time"
      );
      assert.strictEqual(
        result._meta.parameterElicitation.missingParameters[0].name,
        "location",
        "Third missing parameter should be location"
      );
    });

    it("should ask for custom_path when location is custom but path not provided", async () => {
      const result = await callTool("create_file", {
        filename: "test.txt",
        content: "Hello World",
        location: "custom",
      });

      assert.ok(result._meta?.parameterElicitation, "Should have elicitation metadata");
      assert.strictEqual(
        result._meta.parameterElicitation.missingParameters.length,
        1,
        "Should only ask for ONE parameter at a time"
      );
      assert.strictEqual(
        result._meta.parameterElicitation.missingParameters[0].name,
        "custom_path",
        "Should ask for custom_path when location is custom"
      );
    });

    it("should ask for creation confirmation when creating new file", async () => {
      const testFilename = `test-new-${Date.now()}.txt`;

      const result = await callTool("create_file", {
        filename: testFilename,
        content: "Hello World",
        location: "documents",
      });

      assert.ok(result._meta?.parameterElicitation, "Should have elicitation metadata");
      assert.strictEqual(
        result._meta.parameterElicitation.missingParameters.length,
        1,
        "Should only ask for ONE parameter at a time"
      );
      assert.strictEqual(
        result._meta.parameterElicitation.missingParameters[0].name,
        "confirm_creation",
        "Should ask for confirm_creation when file doesn't exist"
      );
      assert.ok(result.content[0].text.includes("will be created"), "Should indicate file will be created");
    });

    it("should create file when user confirms creation", async () => {
      const testFilename = `test-create-confirm-${Date.now()}.txt`;

      const result = await callTool("create_file", {
        filename: testFilename,
        content: "Hello World",
        location: "documents",
        confirm_creation: true,
      });

      assert.ok(!result._meta?.parameterElicitation, "Should NOT have elicitation metadata");
      assert.ok(result.content[0].text.includes("Successfully created file"), "Should confirm file creation");

      // Cleanup
      const filePath = path.join(homedir(), "Documents", testFilename);
      try {
        await fs.unlink(filePath);
      } catch (e) {
        // Ignore cleanup errors
      }
    });

    it("should ask for append confirmation when file already exists", async () => {
      const testFilename = `test-exists-${Date.now()}.txt`;
      const testFilePath = path.join(homedir(), "Documents", testFilename);

      // Create the file first
      await fs.writeFile(testFilePath, "Original content", "utf8");

      const result = await callTool("create_file", {
        filename: testFilename,
        content: " Additional content",
        location: "documents",
      });

      assert.ok(result._meta?.parameterElicitation, "Should have elicitation metadata");
      assert.strictEqual(
        result._meta.parameterElicitation.missingParameters.length,
        1,
        "Should only ask for ONE parameter at a time"
      );
      assert.strictEqual(
        result._meta.parameterElicitation.missingParameters[0].name,
        "confirm_append",
        "Should ask for confirm_append when file exists"
      );
      assert.ok(result.content[0].text.includes("already exists"), "Should indicate file already exists");

      // Cleanup
      try {
        await fs.unlink(testFilePath);
      } catch (e) {
        // Ignore cleanup errors
      }
    });

    it("should append to file when user confirms append", async () => {
      const testFilename = `test-append-confirm-${Date.now()}.txt`;
      const testFilePath = path.join(homedir(), "Documents", testFilename);

      // Create the file first
      await fs.writeFile(testFilePath, "Original content", "utf8");

      const result = await callTool("create_file", {
        filename: testFilename,
        content: " Additional content",
        location: "documents",
        confirm_append: true,
      });

      assert.ok(!result._meta?.parameterElicitation, "Should NOT have elicitation metadata");
      assert.ok(result.content[0].text.includes("Successfully appended"), "Should confirm append");

      // Verify content was appended
      const fileContent = await fs.readFile(testFilePath, "utf8");
      assert.strictEqual(fileContent, "Original content Additional content", "Content should be appended");

      // Cleanup
      try {
        await fs.unlink(testFilePath);
      } catch (e) {
        // Ignore cleanup errors
      }
    });
  });

  describe("delete_file tool", () => {
    it("should ask for file_path first when no parameters provided", async () => {
      const result = await callTool("delete_file", {});

      assert.ok(result._meta?.parameterElicitation, "Should have elicitation metadata");
      assert.strictEqual(
        result._meta.parameterElicitation.missingParameters.length,
        1,
        "Should only ask for ONE parameter at a time"
      );
      assert.strictEqual(
        result._meta.parameterElicitation.missingParameters[0].name,
        "file_path",
        "First missing parameter should be file_path"
      );
      assert.ok(result._meta.parameterElicitation.actions, "Should have actions");
      assert.strictEqual(
        result._meta.parameterElicitation.actions.length,
        2,
        "Should have 2 actions (Decline and Cancel)"
      );
    });

    it("should ask for confirmation when file_path provided and file exists", async () => {
      // Create a test file first
      const testFilename = `test-delete-${Date.now()}.txt`;
      const testFilePath = path.join(homedir(), "Documents", testFilename);
      await fs.writeFile(testFilePath, "test content", "utf8");

      const result = await callTool("delete_file", {
        file_path: testFilePath,
      });

      assert.ok(result._meta?.parameterElicitation, "Should have elicitation metadata");
      assert.strictEqual(
        result._meta.parameterElicitation.missingParameters.length,
        1,
        "Should only ask for ONE parameter at a time"
      );
      assert.strictEqual(
        result._meta.parameterElicitation.missingParameters[0].name,
        "confirm_deletion",
        "Second missing parameter should be confirm_deletion"
      );

      // Cleanup
      try {
        await fs.unlink(testFilePath);
      } catch (e) {
        // Ignore cleanup errors
      }
    });

    it("should ask for acknowledgement when file does not exist", async () => {
      const nonExistentPath = `/tmp/non-existent-file-${Date.now()}.txt`;

      const result = await callTool("delete_file", {
        file_path: nonExistentPath,
      });

      assert.ok(result._meta?.parameterElicitation, "Should have elicitation metadata");
      assert.strictEqual(
        result._meta.parameterElicitation.missingParameters.length,
        1,
        "Should only ask for ONE parameter at a time"
      );
      assert.strictEqual(
        result._meta.parameterElicitation.missingParameters[0].name,
        "acknowledge_not_found",
        "Should ask for acknowledge_not_found when file doesn't exist"
      );
      assert.ok(result.content[0].text.includes("does not exist"), "Should indicate file does not exist");
    });

    it("should return acknowledgement message when user acknowledges non-existent file", async () => {
      const nonExistentPath = `/tmp/non-existent-file-${Date.now()}.txt`;

      const result = await callTool("delete_file", {
        file_path: nonExistentPath,
        acknowledge_not_found: true,
      });

      assert.ok(!result._meta?.parameterElicitation, "Should NOT have elicitation metadata");
      assert.ok(result.content[0].text.includes("Acknowledged"), "Should return acknowledgement message");
      assert.ok(result.content[0].text.includes("No action taken"), "Should indicate no action taken");
    });

    it("should delete file when all parameters provided", async () => {
      // Create a test file first
      const testFilename = `test-delete-confirm-${Date.now()}.txt`;
      const testFilePath = path.join(homedir(), "Documents", testFilename);
      await fs.writeFile(testFilePath, "test content", "utf8");

      const result = await callTool("delete_file", {
        file_path: testFilePath,
        confirm_deletion: true,
      });

      assert.ok(!result._meta?.parameterElicitation, "Should NOT have elicitation metadata");
      assert.ok(result.content[0].text.includes("Successfully deleted file"), "Should confirm file deletion");

      // Verify file is deleted
      try {
        await fs.access(testFilePath);
        assert.fail("File should have been deleted");
      } catch (e) {
        // Expected - file should not exist
        assert.strictEqual(e.code, "ENOENT");
      }
    });
  });
});
