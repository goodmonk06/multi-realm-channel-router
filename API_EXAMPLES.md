# API Usage Examples

This document provides practical examples for integrating with the Multi-Realm Channel Router API.

## Table of Contents

- [Authentication](#authentication)
- [Basic Message Routing](#basic-message-routing)
- [Advanced Routing Examples](#advanced-routing-examples)
- [Managing Channels](#managing-channels)
- [Managing Rules](#managing-rules)
- [Monitoring & Analytics](#monitoring--analytics)

## Authentication

Currently, the API does not require authentication. For production use, consider adding:
- API keys
- JWT tokens
- OAuth 2.0

## Basic Message Routing

### Simple Announcement

```bash
curl -X POST http://localhost:3000/api/route \
  -H "Content-Type: application/json" \
  -d '{
    "communityId": "demo-community-001",
    "purpose": "announcement",
    "content": "Server maintenance scheduled for tonight at 10 PM PST"
  }'
```

### Development Update

```bash
curl -X POST http://localhost:3000/api/route \
  -H "Content-Type: application/json" \
  -d '{
    "communityId": "demo-community-001",
    "purpose": "dev-update",
    "content": "Released v2.0.0 with new dashboard features"
  }'
```

### Member Notification

```bash
curl -X POST http://localhost:3000/api/route \
  -H "Content-Type: application/json" \
  -d '{
    "communityId": "demo-community-001",
    "purpose": "notification",
    "content": "Your monthly report is ready for download",
    "audienceHints": {
      "audienceType": "members"
    }
  }'
```

## Advanced Routing Examples

### Tagged Messages

```bash
curl -X POST http://localhost:3000/api/route \
  -H "Content-Type: application/json" \
  -d '{
    "communityId": "demo-community-001",
    "purpose": "notification",
    "content": "Critical security update required",
    "audienceHints": {
      "tags": ["urgent", "security"]
    }
  }'
```

### Regional Targeting

```bash
curl -X POST http://localhost:3000/api/route \
  -H "Content-Type: application/json" \
  -d '{
    "communityId": "demo-community-001",
    "purpose": "notification",
    "content": "New features available in your region",
    "metadata": {
      "region": "us-west",
      "tier": "premium"
    }
  }'
```

### Marketing Campaign

```bash
curl -X POST http://localhost:3000/api/route \
  -H "Content-Type: application/json" \
  -d '{
    "communityId": "demo-community-001",
    "purpose": "marketing",
    "content": "Special offer: 20% off for the next 24 hours!",
    "metadata": {
      "campaignId": "summer-sale-2024",
      "source": "email-campaign"
    }
  }'
```

## Managing Channels

### Create a Discord Channel

```bash
curl -X POST http://localhost:3000/api/channels \
  -H "Content-Type: application/json" \
  -d '{
    "communityId": "demo-community-001",
    "realmType": "discord",
    "externalChannelId": "1234567890",
    "label": "Discord - Community Announcements",
    "metaJson": {
      "serverName": "My Community Server",
      "channelName": "announcements"
    }
  }'
```

### Create a Slack Channel

```bash
curl -X POST http://localhost:3000/api/channels \
  -H "Content-Type: application/json" \
  -d '{
    "communityId": "demo-community-001",
    "realmType": "slack",
    "externalChannelId": "C01234ABCDE",
    "label": "Slack - General",
    "metaJson": {
      "workspaceName": "My Workspace",
      "channelName": "general"
    }
  }'
```

### List All Channels

```bash
curl -X GET "http://localhost:3000/api/channels?communityId=demo-community-001"
```

### Update a Channel

```bash
curl -X PATCH http://localhost:3000/api/channels/CHANNEL_ID \
  -H "Content-Type: application/json" \
  -d '{
    "label": "Discord - Updated Label",
    "metaJson": {
      "priority": "high"
    }
  }'
```

### Delete a Channel

```bash
curl -X DELETE http://localhost:3000/api/channels/CHANNEL_ID
```

## Managing Rules

### Create an Announcement Rule

```bash
curl -X POST http://localhost:3000/api/rules \
  -H "Content-Type: application/json" \
  -d '{
    "communityId": "demo-community-001",
    "key": "announcements-to-discord",
    "description": "Route all announcements to Discord general channel",
    "criteriaJson": {
      "purpose": "announcement"
    },
    "targetRealmChannelId": "CHANNEL_ID_HERE",
    "priority": 100,
    "isActive": true
  }'
```

### Create a Conditional Rule

```bash
curl -X POST http://localhost:3000/api/rules \
  -H "Content-Type: application/json" \
  -d '{
    "communityId": "demo-community-001",
    "key": "urgent-member-notifications",
    "description": "Route urgent member notifications to LINE",
    "criteriaJson": {
      "purpose": "notification",
      "audienceType": "members",
      "tags": ["urgent"]
    },
    "targetRealmChannelId": "CHANNEL_ID_HERE",
    "priority": 90,
    "isActive": true
  }'
```

### Create a Fallback Rule

```bash
curl -X POST http://localhost:3000/api/rules \
  -H "Content-Type: application/json" \
  -d '{
    "communityId": "demo-community-001",
    "key": "fallback-to-slack",
    "description": "Fallback: route everything else to Slack",
    "criteriaJson": {},
    "targetRealmChannelId": "CHANNEL_ID_HERE",
    "priority": 0,
    "isActive": true
  }'
```

### List All Rules

```bash
curl -X GET "http://localhost:3000/api/rules?communityId=demo-community-001"
```

### Update a Rule

```bash
curl -X PATCH http://localhost:3000/api/rules/RULE_ID \
  -H "Content-Type: application/json" \
  -d '{
    "priority": 95,
    "isActive": false
  }'
```

### Delete a Rule

```bash
curl -X DELETE http://localhost:3000/api/rules/RULE_ID
```

## Monitoring & Analytics

### Get Routing Statistics

```bash
curl -X GET "http://localhost:3000/api/stats/demo-community-001"
```

Response:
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

### Get Message Logs

All logs:
```bash
curl -X GET "http://localhost:3000/api/logs?communityId=demo-community-001&limit=50&offset=0"
```

Only successful:
```bash
curl -X GET "http://localhost:3000/api/logs?communityId=demo-community-001&status=success&limit=50"
```

Only failed:
```bash
curl -X GET "http://localhost:3000/api/logs?communityId=demo-community-001&status=failed&limit=50"
```

## Integration Patterns

### Webhook Integration

If you're building a webhook receiver:

```javascript
// Express.js example
app.post('/webhook', async (req, res) => {
  const { event, data } = req.body;

  // Route to appropriate channel based on event type
  await axios.post('http://localhost:3000/api/route', {
    communityId: 'your-community-id',
    purpose: event,
    content: data.message,
    metadata: {
      source: 'webhook',
      eventId: data.id
    }
  });

  res.status(200).send('OK');
});
```

### Scheduled Messages

Using a cron job or scheduler:

```javascript
// Node-cron example
const cron = require('node-cron');

// Send daily digest at 9 AM
cron.schedule('0 9 * * *', async () => {
  await axios.post('http://localhost:3000/api/route', {
    communityId: 'your-community-id',
    purpose: 'announcement',
    content: 'Good morning! Here is your daily digest...',
    metadata: {
      source: 'scheduled',
      type: 'daily-digest'
    }
  });
});
```

### Bulk Message Routing

```javascript
async function routeMultipleMessages(messages) {
  const results = await Promise.all(
    messages.map(msg =>
      axios.post('http://localhost:3000/api/route', {
        communityId: 'your-community-id',
        ...msg
      })
    )
  );

  return results;
}
```

## Error Handling

Always handle errors appropriately:

```javascript
try {
  const response = await axios.post('http://localhost:3000/api/route', {
    communityId: 'your-community-id',
    purpose: 'announcement',
    content: 'Test message'
  });

  if (response.data.success) {
    console.log('Message routed successfully:', response.data.messageId);
  } else {
    console.error('Routing failed:', response.data.error);
  }
} catch (error) {
  console.error('API request failed:', error.message);
}
```

## Rate Limiting (Future Enhancement)

For production, consider implementing rate limiting. Example setup:

```javascript
// Using express-rate-limit
const rateLimit = require('express-rate-limit');

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});

app.use('/api/route', limiter);
```
