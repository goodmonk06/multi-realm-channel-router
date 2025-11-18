# Architecture Overview

## System Design

The Multi-Realm Channel Router is designed as a **message routing orchestration system** that abstracts multiple messaging platforms behind a unified API. The system follows a **layered architecture** with clear separation of concerns.

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     External Systems                         │
│         (Web Apps, Mobile Apps, Microservices)              │
└──────────────────────┬──────────────────────────────────────┘
                       │ HTTP/REST API
                       ▼
┌─────────────────────────────────────────────────────────────┐
│                    API Layer (Fastify)                       │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │   Routes     │  │  Validation  │  │    Error     │     │
│  │   /api/*     │  │    (Zod)     │  │   Handler    │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│                  Service Layer                               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │   Routing    │  │   Template   │  │    Batch     │     │
│  │   Engine     │  │   Service    │  │   Service    │     │
│  └──────┬───────┘  └──────────────┘  └──────────────┘     │
│         │                                                    │
│  ┌──────▼──────────────────────────────────────────┐       │
│  │           Event Bus (Pub/Sub)                    │       │
│  └──────────────────────────────────────────────────┘       │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│                  Adapter Layer                               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │   Discord    │  │    Slack     │  │     LINE     │     │
│  │   Adapter    │  │   Adapter    │  │   Adapter    │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
│  ┌──────────────┐  ┌──────────────┐                        │
│  │  Instagram   │  │    Other     │                        │
│  │   Adapter    │  │   Adapter    │                        │
│  └──────────────┘  └──────────────┘                        │
└──────────────────────┬──────────────────────────────────────┘
                       │ Platform APIs
                       ▼
┌─────────────────────────────────────────────────────────────┐
│              External Messaging Platforms                    │
│     Discord | Slack | LINE | Instagram | Others             │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│                  Cross-Cutting Concerns                      │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │   Logging    │  │    Metrics   │  │    Events    │     │
│  │   (Logger)   │  │  (Collector) │  │  (EventBus)  │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│               Data Layer (PostgreSQL + Prisma)               │
│  RealmChannel | RoutingRule | MessageTemplate               │
│  BatchJob | WebhookEndpoint | CommunityConfig               │
└─────────────────────────────────────────────────────────────┘
```

## Core Components

### 1. API Layer (`src/routes/`)

**Purpose**: HTTP interface for external systems

**Components**:
- **Route Handlers**: Define API endpoints
- **Request Validation**: Zod schemas for input validation
- **Error Handling**: Centralized error handler
- **Response Formatting**: Consistent API responses

**Key Files**:
- `routes/route.ts` - Message routing endpoint
- `routes/templates.ts` - Template management
- `routes/batch.ts` - Batch operations
- `routes/channels.ts` - Channel CRUD
- `routes/rules.ts` - Rule management

### 2. Service Layer (`src/services/`)

**Purpose**: Business logic and orchestration

**Components**:
- **RoutingEngine**: Core routing logic with rule evaluation
- **TemplateService**: Template management and interpolation
- **BatchService**: Batch routing operations

**Responsibilities**:
- Rule matching algorithm
- Message routing decisions
- Template variable interpolation
- Batch job orchestration
- Analytics and statistics

**Key Design Patterns**:
- **Strategy Pattern**: Different routing strategies
- **Template Method**: Common routing flow with customization points
- **Observer Pattern**: Event emission for extensibility

### 3. Adapter Layer (`src/adapters/`)

**Purpose**: Abstract platform-specific APIs

**Design**:
```typescript
interface ChannelAdapter {
  realmType: RealmType;
  sendMessage(params: SendMessageParams): Promise<SendMessageResult>;
  validateConfig?(config: Record<string, unknown>): boolean;
}
```

**Adapters**:
- `DiscordAdapter` - Discord API integration
- `SlackAdapter` - Slack Web API integration
- `LineAdapter` - LINE Messaging API integration
- `InstagramAdapter` - Instagram Graph API integration
- `OtherAdapter` - Generic/custom platforms

**Adapter Registry**:
- Singleton pattern for adapter management
- Runtime adapter registration
- Factory pattern for adapter creation

### 4. Event System (`src/lib/events.ts`)

**Purpose**: Decouple components via pub/sub

**Event Types**:
- `message.routed` - Message successfully routed
- `rule.matched` - Routing rule matched
- `adapter.failed` - Adapter failure
- `channel.health_changed` - Channel status change
- `batch.completed` - Batch job completed
- `template.used` - Template interpolated
- `webhook.triggered` - Webhook fired

**Usage**:
```typescript
// Subscribe
eventBus.on('message.routed', async (event) => {
  // Handle event
});

// Emit
await eventBus.emit(createEvent<MessageRoutedEvent>('message.routed', data));
```

### 5. Observability (`src/lib/`)

**Logging** (`logger.ts`):
- Structured JSON logging
- Contextual logging with metadata
- Log levels: debug, info, warn, error

**Metrics** (`metrics.ts`):
- Counters: `messages_routed_total`, `adapter_calls_total`
- Gauges: `active_rules_count`
- Histograms: `routing_duration_ms`
- Function timing with `measureAsync()`

**Error Handling** (`errors.ts`):
- Custom error classes: `ValidationError`, `NotFoundError`, `ConflictError`
- Global error handler with consistent responses
- Error logging and metrics

## Data Model

### Core Entities

**RealmChannel** - Represents a messaging platform channel
- Fields: `id`, `communityId`, `realmType`, `externalChannelId`, `status`, `tags`
- Health tracking: `lastSuccessfulSend`, `errorCount`

**RoutingRule** - Defines message routing logic
- Fields: `id`, `key`, `criteriaJson`, `targetRealmChannelId`, `priority`, `version`
- Supports: Purpose matching, audience targeting, tag filtering, custom fields

**MessageTemplate** - Reusable message templates
- Fields: `id`, `name`, `content`, `variables`, `usageCount`
- Variable interpolation: `{{ variableName }}`

**BatchJob** - Tracks bulk routing operations
- Fields: `id`, `totalMessages`, `processedCount`, `status`
- Progress tracking and cancellation support

**CommunityConfig** - Per-community settings
- Fields: `id`, `name`, `settings`, `rateLimitPerMinute`
- Centralized configuration management

**WebhookEndpoint** - External integrations
- Fields: `id`, `url`, `eventTypes`, `secret`
- Webhook delivery tracking with retries

### Relationships

```
CommunityConfig
  ├─ hasMany → RealmChannel
  ├─ hasMany → RoutingRule
  ├─ hasMany → MessageTemplate
  ├─ hasMany → BatchJob
  └─ hasMany → WebhookEndpoint

RealmChannel
  ├─ hasMany → RoutingRule (as target)
  ├─ hasMany → RoutedMessageLog
  └─ belongsToMany → ChannelGroup

RoutingRule
  ├─ belongsTo → RealmChannel (target)
  ├─ hasMany → RoutedMessageLog
  └─ hasMany → RuleVersion (history)

BatchJob
  └─ hasMany → RoutedMessageLog

MessageTemplate
  └─ hasMany → RoutedMessageLog
```

## Request Flow

### Simple Message Routing

```
1. Client → POST /api/route
   {
     "communityId": "demo-001",
     "purpose": "announcement",
     "content": "Hello world"
   }

2. API Layer
   ├─ Validate request (Zod)
   ├─ Log request
   └─ Call RoutingEngine.routeMessage()

3. Routing Engine
   ├─ Find matching rules (priority order)
   ├─ Emit "rule.matched" event
   ├─ Fetch target RealmChannel
   ├─ Get appropriate Adapter
   └─ Call adapter.sendMessage()

4. Adapter Layer
   ├─ Platform-specific API call
   ├─ Handle response/errors
   └─ Return SendMessageResult

5. Routing Engine
   ├─ Create RoutedMessageLog
   ├─ Update channel health
   ├─ Emit "message.routed" event
   ├─ Record metrics
   └─ Return result

6. API Layer
   └─ Return response to client
```

### Batch Routing Flow

```
1. Client → POST /api/batch
   { "messages": [...100 messages] }

2. Batch Service
   ├─ Create BatchJob record
   ├─ Start background processing
   └─ Return 202 Accepted with jobId

3. Background Worker
   ├─ Process each message
   ├─ Update progress periodically
   ├─ Handle partial failures
   └─ Mark job complete

4. Client → GET /api/batch/:jobId
   └─ Get real-time progress
```

## Extensibility Points

### 1. Custom Adapters

Add new platform support by implementing `ChannelAdapter` interface:

```typescript
export class CustomAdapter extends BaseChannelAdapter {
  realmType: RealmType = 'other';

  async sendMessage(params: SendMessageParams): Promise<SendMessageResult> {
    // Your implementation
  }
}

// Register
adapterRegistry.registerAdapter(new CustomAdapter());
```

### 2. Event Handlers

Subscribe to system events for custom logic:

```typescript
eventBus.on('message.routed', async (event) => {
  // Custom analytics, notifications, etc.
});
```

### 3. Routing Criteria

Extend `criteriaJson` with custom fields:

```json
{
  "purpose": "notification",
  "customFields": {
    "region": "us-west",
    "tier": "premium",
    "myCustomField": "value"
  }
}
```

### 4. Webhooks

Configure webhooks for external integrations:

```typescript
POST /api/webhooks
{
  "url": "https://myapp.com/hooks",
  "eventTypes": ["message.routed", "batch.completed"]
}
```

## Performance Considerations

### Scalability

- **Horizontal Scaling**: Stateless API servers
- **Database Connection Pooling**: Prisma client pooling
- **Caching**: Redis (future) for rules and channels
- **Job Queues**: BullMQ/SQS (future) for batch processing

### Optimization

- **Rule Indexing**: Priority-based ordering reduces iterations
- **Lazy Loading**: Only load required relationships
- **Batch Operations**: Process multiple messages efficiently
- **Metrics Collection**: In-memory with periodic flush

### Rate Limiting

- Per-community rate limits: `rateLimitPerMinute`, `rateLimitPerHour`
- Adapter-level throttling (future)
- Queue-based message buffering (future)

## Security

### Current

- Input validation with Zod
- Database parameterization (Prisma)
- Error message sanitization
- CORS configuration

### Future

- API key authentication
- JWT token validation
- Webhook signature verification (HMAC)
- Rate limiting per API key
- Audit logging

## Monitoring & Observability

### Metrics Tracked

- `messages_routed_total` - Total messages processed
- `routing_duration_ms` - Routing latency
- `adapter_calls_total` - Adapter invocations
- `adapter_errors_total` - Adapter failures
- `active_rules_count` - Active rules per community

### Log Aggregation

- Structured JSON logs
- Request/response logging
- Error stack traces
- Performance timings

### Health Checks

- `/health` - API server health
- `/metrics` - Prometheus-compatible metrics
- Channel health tracking in database

## Deployment

### Docker

```bash
docker-compose up -d
```

Components:
- `app` - Node.js application
- `postgres` - PostgreSQL database
- `redis` - (Future) Caching layer

### Environment Variables

Required:
- `DATABASE_URL` - PostgreSQL connection string
- `PORT` - API server port
- `NODE_ENV` - Environment (development/production)

Optional:
- `DISCORD_BOT_TOKEN` - Discord integration
- `SLACK_BOT_TOKEN` - Slack integration
- `LINE_CHANNEL_ACCESS_TOKEN` - LINE integration
- `INSTAGRAM_ACCESS_TOKEN` - Instagram integration

## Future Enhancements

### Phase 4+

- **Real API Integrations**: Actual platform SDK usage
- **Message Queue**: Redis/RabbitMQ for async processing
- **Circuit Breaker**: Resilience patterns for adapters
- **Admin UI**: React/Next.js dashboard
- **GraphQL API**: Alternative to REST
- **Multi-tenancy**: Organization-level isolation
- **A/B Testing**: Route to different channels for testing
- **Machine Learning**: Optimize routing based on engagement
- **Rich Media**: Images, videos, attachments
- **Message Threading**: Conversation tracking
