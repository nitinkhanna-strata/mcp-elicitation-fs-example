#!/bin/bash

echo "=========================================="
echo "MCP Filesystem Server - Inspector Demo"
echo "=========================================="
echo ""
echo "Starting MCP Inspector..."
echo ""
echo "This will:"
echo "  1. Launch the MCP Inspector in your browser"
echo "  2. Connect to the filesystem MCP server"
echo "  3. Let you test the elicitation flow interactively"
echo ""
echo "Once the inspector opens, you can:"
echo "  - Click 'Tools' to see create_file and delete_file"
echo "  - Test elicitation by calling tools with missing parameters"
echo "  - Watch the server ask for one parameter at a time"
echo ""
echo "Press Ctrl+C to stop the inspector when done."
echo ""
echo "=========================================="
echo ""

npm run inspector
