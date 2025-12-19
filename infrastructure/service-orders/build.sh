#!/bin/bash

set -e

echo "🔨 Building Orders Lambda bundle..."

# Clean old zip
rm -f orders.zip

# Install production dependencies
npm install --production

# Create zip
zip -r orders.zip \
  src \
  node_modules \
  package.json \
  -x "*.DS_Store" \
  -x "*.test.js" \
  -x "*/__tests__/*" \
  -x "*/test/*" \
  -x "*/tests/*" \
  -x "*.md" \
  -x "*.txt" \
  -x "*.map"

echo "✅ Build complete → orders.zip created!"
echo "📦 Verifying handler files in ZIP:"
unzip -l orders.zip | grep "src/handlers/.*\.js$" | head -10
ls -lh orders.zip

