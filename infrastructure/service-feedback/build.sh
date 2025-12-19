#!/bin/bash

set -e

echo "🔨 Building Feedback Lambda bundle..."

# Clean old zip
rm -f feedback.zip

# Install production dependencies
npm install --production

# Create zip
zip -r feedback.zip \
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

echo "✅ Build complete → feedback.zip created!"
echo "📦 Verifying handler files in ZIP:"
unzip -l feedback.zip | grep "src/handlers/.*\.js$" | head -10
ls -lh feedback.zip





