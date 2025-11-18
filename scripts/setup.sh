#!/bin/bash
# Setup script for development environment

set -e

echo "🚀 Setting up Multi-Realm Channel Router development environment"
echo "================================================================"
echo ""

# Check for Node.js
echo "✓ Checking for Node.js..."
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 18+ first."
    exit 1
fi
NODE_VERSION=$(node -v)
echo "  Found Node.js $NODE_VERSION"
echo ""

# Check for Docker
echo "✓ Checking for Docker..."
if ! command -v docker &> /dev/null; then
    echo "⚠️  Docker is not installed. You'll need it for the database."
    echo "  Continue anyway? (y/n)"
    read -r response
    if [[ ! "$response" =~ ^[Yy]$ ]]; then
        exit 1
    fi
else
    DOCKER_VERSION=$(docker -v)
    echo "  Found $DOCKER_VERSION"
fi
echo ""

# Install dependencies
echo "📦 Installing dependencies..."
npm install
echo ""

# Copy .env if it doesn't exist
if [ ! -f .env ]; then
    echo "📝 Creating .env file from .env.example..."
    cp .env.example .env
    echo "  Please edit .env with your configuration"
else
    echo "✓ .env file already exists"
fi
echo ""

# Start PostgreSQL
echo "🐘 Starting PostgreSQL with Docker..."
if command -v docker &> /dev/null; then
    docker-compose up -d postgres
    echo "  Waiting for PostgreSQL to be ready..."
    sleep 5
else
    echo "⚠️  Skipping PostgreSQL startup (Docker not available)"
fi
echo ""

# Generate Prisma client
echo "🔧 Generating Prisma client..."
npm run db:generate
echo ""

# Run migrations
echo "🗄️  Running database migrations..."
npm run db:migrate
echo ""

# Seed database
echo "🌱 Seeding database..."
npm run db:seed
echo ""

echo "✅ Setup complete!"
echo ""
echo "Next steps:"
echo "  1. Review and edit .env if needed"
echo "  2. Run 'npm run dev' to start the development server"
echo "  3. Visit http://localhost:3000/health to verify"
echo "  4. Use scripts/test-api.sh to test the API"
echo ""
