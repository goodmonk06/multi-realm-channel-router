# Multi-Realm Channel Router

A flexible, rule-based message routing system that abstracts multiple messaging platforms (LINE, Discord, Slack, Instagram, and more) and intelligently routes messages to the appropriate channels.

LINE, Discord, Slack, Instagramなど複数チャネル間でメッセージや告知をルーティングするマルチレルムチャネルルーター。

## 🌟 Features

- **Rule-Based Routing**: Define flexible routing rules with criteria matching
- **Multi-Platform Support**: Built-in adapters for Discord, Slack, LINE, Instagram, and generic platforms
- **Priority System**: Route messages based on rule priority
- **Audit Logging**: Track all routed messages with success/failure status
- **RESTful API**: Clean HTTP API for integration with upstream systems
- **Type-Safe**: Built with TypeScript for robust type checking
- **Docker Ready**: Containerized deployment with Docker Compose
- **Test Coverage**: Unit tests for core routing logic and adapters

## 🏗 Architecture

```
┌─────────────────────┐
│  Upstream Systems   │
│  (Your Apps/APIs)   │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────────────────────┐
│     Multi-Realm Channel Router      │
│                                     │
│  ┌───────────────────────────────┐ │
│  │    Routing Engine             │ │
│  │  - Rule Evaluation            │ │
│  │  - Priority Matching          │ │
│  │  - Message Logging            │ │
│  └───────────────────────────────┘ │
│                                     │
│  ┌───────────────────────────────┐ │
│  │    Channel Adapters           │ │
│  │  - Discord  - Slack           │ │
│  │  - LINE     - Instagram       │ │
│  │  - Other                      │ │
│  └───────────────────────────────┘ │
└──────────┬──────────────────────────┘
           │
           ▼
┌─────────────────────────────────────┐
│     Messaging Platforms             │
│  Discord | Slack | LINE | Instagram │
└─────────────────────────────────────┘
```

## 📊 Database Schema

### RealmChannel
Represents a channel on a messaging platform.

| Field             | Type      | Description                          |
|-------------------|-----------|--------------------------------------|
| id                | String    | Unique identifier                    |
| communityId       | String    | Community/organization identifier    |
| realmType         | Enum      | Platform type (discord, slack, etc.) |
| externalChannelId | String    | Platform-specific channel ID         |
| label             | String?   | Human-readable label                 |
| metaJson          | Json?     | Additional metadata                  |

### RoutingRule
Defines routing logic with criteria matching.

| Field                | Type    | Description                        |
|----------------------|---------|------------------------------------|
| id                   | String  | Unique identifier                  |
| communityId          | String  | Community/organization identifier  |
| key                  | String  | Unique rule key                    |
| description          | String? | Human-readable description         |
| criteriaJson         | Json    | Matching criteria                  |
| targetRealmChannelId | String  | Target channel ID                  |
| priority             | Int     | Rule priority (higher = first)     |
| isActive             | Boolean | Whether rule is active             |

### RoutedMessageLog
Audit log of routed messages.

| Field          | Type         | Description                    |
|----------------|--------------|--------------------------------|
| id             | String       | Unique identifier              |
| ruleId         | String?      | Matched rule ID                |
| realmChannelId | String       | Target channel ID              |
| payloadJson    | Json         | Message payload                |
| status         | Enum         | success or failed              |
| errorMessage   | String?      | Error details if failed        |
| createdAt      | DateTime     | When message was routed        |

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- Docker & Docker Compose (for containerized deployment)
- PostgreSQL (or use Docker)

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd multi-realm-channel-router

# Install dependencies
npm install

# Copy environment file
cp .env.example .env

# Edit .env with your database credentials
# DATABASE_URL="postgresql://postgres:postgres@localhost:5432/channel_router?schema=public"
```

### Development

```bash
# Start PostgreSQL with Docker
docker-compose up postgres -d

# Generate Prisma client
npm run db:generate

# Run database migrations
npm run db:migrate

# Seed the database with example data
npm run db:seed

# Start development server
npm run dev
```

The API will be available at `http://localhost:3000`

### Docker Deployment

```bash
# Build and start all services
docker-compose up -d

# View logs
docker-compose logs -f app

# Stop services
docker-compose down
```

## 📡 API Documentation

### Base URL
```
http://localhost:3000
```

### Endpoints

#### 1. Route Message (Main Endpoint)

**POST** `/api/route`

Routes a message based on defined rules.

**Request Body:**
```json
{
  "communityId": "demo-community-001",
  "purpose": "announcement",
  "content": "Hello from the routing system!",
  "audienceHints": {
    "audienceType": "members",
    "tags": ["urgent", "important"]
  },
  "metadata": {
    "source": "admin-panel",
    "userId": "user-123"
  }
}
```

**Response (Success):**
```json
{
  "success": true,
  "messageId": "clx1234567890",
  "ruleMatched": {
    "key": "general-announcement",
    "description": "Route general announcements to Discord"
  },
  "channelInfo": {
    "realmType": "discord",
    "label": "Discord - General Announcements"
  }
}
```

**Response (Error):**
```json
{
  "success": false,
  "messageId": "clx1234567890",
  "error": "No matching routing rule found"
}
```

#### 2. Manage Channels

**GET** `/api/channels?communityId=demo-community-001`

List all realm channels.

**POST** `/api/channels`

Create a new realm channel.

```json
{
  "communityId": "demo-community-001",
  "realmType": "discord",
  "externalChannelId": "1234567890",
  "label": "Discord - General",
  "metaJson": {
    "serverName": "My Server"
  }
}
```

**GET** `/api/channels/:id`

Get a specific channel.

**PATCH** `/api/channels/:id`

Update a channel.

**DELETE** `/api/channels/:id`

Delete a channel.

#### 3. Manage Routing Rules

**GET** `/api/rules?communityId=demo-community-001`

List all routing rules.

**POST** `/api/rules`

Create a new routing rule.

```json
{
  "communityId": "demo-community-001",
  "key": "dev-updates",
  "description": "Route dev updates to Discord",
  "criteriaJson": {
    "purpose": "dev-update"
  },
  "targetRealmChannelId": "clx1234567890",
  "priority": 90,
  "isActive": true
}
```

**GET** `/api/rules/:id`

Get a specific rule.

**PATCH** `/api/rules/:id`

Update a rule.

**DELETE** `/api/rules/:id`

Delete a rule.

#### 4. Statistics & Logs

**GET** `/api/stats/:communityId`

Get routing statistics.

**Response:**
```json
{
  "stats": {
    "totalMessages": 150,
    "successCount": 145,
    "failedCount": 5,
    "successRate": 96.67,
    "ruleUsage": [
      {
        "ruleId": "clx1234567890",
        "count": 50
      }
    ]
  }
}
```

**GET** `/api/logs?communityId=demo-community-001&status=success&limit=50&offset=0`

Get message logs with filtering.

## 🎯 Routing Criteria

Routing rules use `criteriaJson` to define matching logic. Multiple criteria are combined with AND logic.

### Supported Criteria

```typescript
{
  "purpose": "announcement",           // Match specific purpose
  "audienceType": "members",          // Match audience type
  "tags": ["urgent", "important"],    // Match if ANY tag is present
  "customFields": {                   // Match custom metadata fields
    "region": "us-west",
    "tier": "premium"
  }
}
```

### Examples

**1. General Announcements**
```json
{
  "purpose": "announcement"
}
```

**2. Member-Specific Notifications**
```json
{
  "purpose": "notification",
  "audienceType": "members"
}
```

**3. Urgent Marketing with Tags**
```json
{
  "purpose": "marketing",
  "tags": ["urgent"]
}
```

**4. Regional Premium Users**
```json
{
  "purpose": "notification",
  "customFields": {
    "region": "us-west",
    "tier": "premium"
  }
}
```

**5. Fallback Rule (Matches Everything)**
```json
{}
```

## 🔌 Integration Guide for Upstream Systems

### Contract Overview

Your upstream system should POST messages to `/api/route` with the following contract:

```typescript
interface RouteMessageRequest {
  communityId: string;           // Required: Your community/org ID
  purpose?: string;              // Optional: Message purpose/type
  content: string;               // Required: Message content
  audienceHints?: {              // Optional: Routing hints
    audienceType?: string;
    tags?: string[];
    [key: string]: any;
  };
  metadata?: Record<string, any>; // Optional: Additional data
}
```

### Integration Examples

**Node.js/TypeScript:**
```typescript
import axios from 'axios';

async function sendMessage(content: string) {
  const response = await axios.post('http://localhost:3000/api/route', {
    communityId: 'your-community-id',
    purpose: 'announcement',
    content: content,
    audienceHints: {
      audienceType: 'all',
      tags: ['important']
    }
  });

  return response.data;
}
```

**Python:**
```python
import requests

def send_message(content: str):
    response = requests.post('http://localhost:3000/api/route', json={
        'communityId': 'your-community-id',
        'purpose': 'announcement',
        'content': content,
        'audienceHints': {
            'audienceType': 'all',
            'tags': ['important']
        }
    })

    return response.json()
```

**cURL:**
```bash
curl -X POST http://localhost:3000/api/route \
  -H "Content-Type: application/json" \
  -d '{
    "communityId": "your-community-id",
    "purpose": "announcement",
    "content": "Your message here",
    "audienceHints": {
      "tags": ["important"]
    }
  }'
```

## 🧪 Testing

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run with coverage
npm test -- --coverage
```

## 🛠 Development Scripts

```bash
npm run dev          # Start development server
npm run build        # Build for production
npm start            # Start production server
npm test             # Run tests
npm run db:generate  # Generate Prisma client
npm run db:push      # Push schema to database
npm run db:migrate   # Run migrations
npm run db:seed      # Seed database
npm run db:studio    # Open Prisma Studio
npm run lint         # Lint code
npm run format       # Format code
```

## 📝 Environment Variables

```env
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/channel_router?schema=public"

# Server
PORT=3000
NODE_ENV=development

# Channel API Keys (Optional - for production use)
DISCORD_BOT_TOKEN=your_discord_bot_token
SLACK_BOT_TOKEN=your_slack_bot_token
LINE_CHANNEL_ACCESS_TOKEN=your_line_token
INSTAGRAM_ACCESS_TOKEN=your_instagram_token
```

## 🔐 Channel Adapter Implementation

The current adapters are stubs for demonstration. For production use, implement actual API calls:

### Discord Example
```typescript
// In production, install discord.js
import { Client } from 'discord.js';

async sendMessage(params: SendMessageParams) {
  const client = new Client({ intents: [...] });
  await client.login(this.botToken);

  const channel = await client.channels.fetch(params.channelId);
  const message = await channel.send(params.content);

  return {
    success: true,
    externalMessageId: message.id
  };
}
```

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

MIT License - see LICENSE file for details

## 🙏 Acknowledgments

Built with:
- [Fastify](https://www.fastify.io/) - Fast web framework
- [Prisma](https://www.prisma.io/) - Modern database toolkit
- [TypeScript](https://www.typescriptlang.org/) - Type safety
- [Zod](https://github.com/colinhacks/zod) - Schema validation

---

**Need help?** Open an issue or contact the maintainers.
