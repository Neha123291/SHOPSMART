#!/bin/bash
set -e

echo "Building inventory service..."

# Create zip file
zip -r inventory.zip src/ node_modules/ package.json

echo "✅ Build complete: inventory.zip"

