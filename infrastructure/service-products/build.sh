#!/bin/bash

set -e

echo "🔨 Building Products Lambda bundle..."

# Clean old zip
rm -f products.zip

# Install production dependencies
npm install --production

# Create zip
zip -r products.zip \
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

echo "✅ Build complete → products.zip created!"
echo "📦 Verifying handler files in ZIP:"
unzip -l products.zip | grep "src/handlers/.*\.js$" | head -10
ls -lh products.zip

