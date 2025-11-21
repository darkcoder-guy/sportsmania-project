#!/bin/bash

echo "🔍 Checking MongoDB Setup..."
echo ""

# Check if mongosh is installed
if command -v mongosh &> /dev/null; then
    echo "✅ MongoDB Shell (mongosh) is installed"
    mongosh --version
else
    echo "❌ MongoDB Shell (mongosh) not found"
    echo ""
    echo "Please install MongoDB:"
    echo "  macOS:    brew install mongodb-community"
    echo "  Ubuntu:   sudo apt-get install mongodb"
    echo "  Windows:  Download from https://www.mongodb.com/try/download/community"
    echo ""
    exit 1
fi

echo ""

# Check if MongoDB is running
if mongosh --eval "db.version()" --quiet &> /dev/null; then
    echo "✅ MongoDB is running"
    VERSION=$(mongosh --eval "db.version()" --quiet 2>/dev/null | tr -d '\n')
    echo "   Version: $VERSION"
else
    echo "❌ MongoDB is not running"
    echo ""
    echo "Start MongoDB:"
    echo "  macOS:    brew services start mongodb-community"
    echo "  Ubuntu:   sudo systemctl start mongodb"
    echo "  Windows:  Start MongoDB service from Services"
    echo ""
    exit 1
fi

echo ""
echo "🎉 MongoDB is ready!"
echo ""
echo "Next steps:"
echo "  1. npm run server     (in one terminal)"
echo "  2. npm run dev        (in another terminal)"
echo ""
