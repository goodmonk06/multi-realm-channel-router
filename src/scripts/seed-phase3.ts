import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting Phase 3 comprehensive database seed...');

  // Clean existing data in correct order (respecting foreign keys)
  await prisma.webhookDelivery.deleteMany({});
  await prisma.webhookEndpoint.deleteMany({});
  await prisma.messageSchedule.deleteMany({});
  await prisma.ruleVersion.deleteMany({});
  await prisma.routedMessageLog.deleteMany({});
  await prisma.batchJob.deleteMany({});
  await prisma.messageTemplate.deleteMany({});
  await prisma.channelGroupMember.deleteMany({});
  await prisma.channelGroup.deleteMany({});
  await prisma.routingRule.deleteMany({});
  await prisma.realmChannel.deleteMany({});
  await prisma.communityConfig.deleteMany({});

  console.log('✓ Cleaned existing data');

  // Create community configs
  const demoComm = await prisma.communityConfig.create({
    data: {
      id: 'demo-community-001',
      name: 'Demo Community',
      settings: {
        timezone: 'UTC',
        defaultLanguage: 'en',
        features: ['templates', 'batch', 'webhooks'],
      },
      rateLimitPerMinute: 100,
      rateLimitPerHour: 5000,
      maxRetries: 3,
    },
  });

  const betaComm = await prisma.communityConfig.create({
    data: {
      id: 'beta-community-002',
      name: 'Beta Test Community',
      settings: {
        timezone: 'America/New_York',
        defaultLanguage: 'en',
        features: ['templates'],
      },
      rateLimitPerMinute: 50,
      rateLimitPerHour: 2000,
    },
  });

  console.log('✓ Created 2 community configs');

  // Create realm channels for demo community
  const discordGeneral = await prisma.realmChannel.create({
    data: {
      communityId: demoComm.id,
      realmType: 'discord',
      externalChannelId: '1234567890',
      label: 'Discord - General Announcements',
      status: 'active',
      tags: ['primary', 'announcements'],
      metaJson: { serverName: 'Demo Server', channelName: 'announcements' },
    },
  });

  const discordDev = await prisma.realmChannel.create({
    data: {
      communityId: demoComm.id,
      realmType: 'discord',
      externalChannelId: '9876543210',
      label: 'Discord - Dev Updates',
      status: 'active',
      tags: ['development'],
      metaJson: { serverName: 'Demo Server', channelName: 'dev-updates' },
    },
  });

  const slackGeneral = await prisma.realmChannel.create({
    data: {
      communityId: demoComm.id,
      realmType: 'slack',
      externalChannelId: 'C01234ABCDE',
      label: 'Slack - General',
      status: 'active',
      tags: ['primary'],
      metaJson: { workspaceName: 'Demo Workspace' },
    },
  });

  const lineGroup = await prisma.realmChannel.create({
    data: {
      communityId: demoComm.id,
      realmType: 'line',
      externalChannelId: 'U1234567890abcdef',
      label: 'LINE - Community Group',
      status: 'active',
      tags: ['mobile', 'japan'],
      metaJson: { groupName: 'Demo Community' },
    },
  });

  const instagramDM = await prisma.realmChannel.create({
    data: {
      communityId: demoComm.id,
      realmType: 'instagram',
      externalChannelId: 'ig_user_12345',
      label: 'Instagram - Official Account',
      status: 'active',
      tags: ['social', 'marketing'],
      metaJson: { username: '@demo_community' },
    },
  });

  console.log('✓ Created 5 realm channels');

  // Create channel groups
  const primaryGroup = await prisma.channelGroup.create({
    data: {
      communityId: demoComm.id,
      name: 'Primary Announcement Channels',
      description: 'Main channels for community-wide announcements',
      tags: ['primary'],
    },
  });

  await prisma.channelGroupMember.createMany({
    data: [
      { groupId: primaryGroup.id, channelId: discordGeneral.id },
      { groupId: primaryGroup.id, channelId: slackGeneral.id },
    ],
  });

  console.log('✓ Created channel groups');

  // Create message templates
  const welcomeTemplate = await prisma.messageTemplate.create({
    data: {
      communityId: demoComm.id,
      name: 'welcome-message',
      description: 'Welcome new members',
      content: 'Welcome to {{ communityName }}, {{ userName }}! We're glad to have you here.',
      variables: ['communityName', 'userName'],
      tags: ['onboarding'],
    },
  });

  const announcementTemplate = await prisma.messageTemplate.create({
    data: {
      communityId: demoComm.id,
      name: 'system-announcement',
      description: 'System-wide announcements',
      content: '🔔 {{ title }}\n\n{{ message }}\n\n- {{ author }}',
      variables: ['title', 'message', 'author'],
      tags: ['announcements'],
    },
  });

  const maintenanceTemplate = await prisma.messageTemplate.create({
    data: {
      communityId: demoComm.id,
      name: 'maintenance-notice',
      description: 'Scheduled maintenance notifications',
      content:
        '⚠️ Scheduled Maintenance\n\nDate: {{ date }}\nDuration: {{ duration }}\n\nServices affected: {{ services }}',
      variables: ['date', 'duration', 'services'],
      tags: ['maintenance', 'system'],
    },
  });

  console.log('✓ Created 3 message templates');

  // Create routing rules
  const announcementRule = await prisma.routingRule.create({
    data: {
      communityId: demoComm.id,
      key: 'general-announcement',
      description: 'Route general announcements to Discord and Slack',
      criteriaJson: { purpose: 'announcement' },
      targetRealmChannelId: discordGeneral.id,
      priority: 100,
      tags: ['announcements'],
    },
  });

  const devUpdateRule = await prisma.routingRule.create({
    data: {
      communityId: demoComm.id,
      key: 'dev-update',
      description: 'Route development updates to Discord dev channel',
      criteriaJson: { purpose: 'dev-update' },
      targetRealmChannelId: discordDev.id,
      priority: 90,
      tags: ['development'],
    },
  });

  const memberNotificationRule = await prisma.routingRule.create({
    data: {
      communityId: demoComm.id,
      key: 'member-notification',
      description: 'Route member-specific notifications to LINE',
      criteriaJson: { purpose: 'notification', audienceType: 'members' },
      targetRealmChannelId: lineGroup.id,
      priority: 80,
      tags: ['members'],
    },
  });

  const marketingRule = await prisma.routingRule.create({
    data: {
      communityId: demoComm.id,
      key: 'marketing-campaign',
      description: 'Route marketing content to Instagram',
      criteriaJson: { purpose: 'marketing' },
      targetRealmChannelId: instagramDM.id,
      priority: 70,
      tags: ['marketing'],
    },
  });

  const fallbackRule = await prisma.routingRule.create({
    data: {
      communityId: demoComm.id,
      key: 'fallback-default',
      description: 'Fallback rule - route everything else to Slack',
      criteriaJson: {},
      targetRealmChannelId: slackGeneral.id,
      priority: 0,
      tags: ['fallback'],
    },
  });

  console.log('✓ Created 5 routing rules');

  // Create rule versions for history
  await prisma.ruleVersion.create({
    data: {
      ruleId: announcementRule.id,
      version: 1,
      criteriaJson: { purpose: 'announcement' },
      targetChannelId: discordGeneral.id,
      priority: 100,
      changedBy: 'system',
      changeReason: 'Initial creation',
    },
  });

  // Create webhooks
  const statusWebhook = await prisma.webhookEndpoint.create({
    data: {
      communityId: demoComm.id,
      name: 'status-updates',
      url: 'https://example.com/webhooks/status',
      secret: 'webhook_secret_123',
      eventTypes: ['message.routed', 'adapter.failed'],
    },
  });

  const analyticsWebhook = await prisma.webhookEndpoint.create({
    data: {
      communityId: demoComm.id,
      name: 'analytics-tracker',
      url: 'https://example.com/webhooks/analytics',
      eventTypes: ['batch.completed', 'template.used'],
    },
  });

  console.log('✓ Created 2 webhook endpoints');

  // Create sample message logs
  await prisma.routedMessageLog.createMany({
    data: [
      {
        ruleId: announcementRule.id,
        realmChannelId: discordGeneral.id,
        templateId: announcementTemplate.id,
        payloadJson: { content: 'Welcome to our community platform!' },
        status: 'success',
        processingTime: 120,
        externalId: 'discord_msg_001',
      },
      {
        ruleId: devUpdateRule.id,
        realmChannelId: discordDev.id,
        payloadJson: { content: 'New API endpoints deployed' },
        status: 'success',
        processingTime: 95,
        externalId: 'discord_msg_002',
      },
      {
        ruleId: memberNotificationRule.id,
        realmChannelId: lineGroup.id,
        payloadJson: { content: 'Your monthly report is ready' },
        status: 'success',
        processingTime: 150,
        externalId: 'line_msg_001',
      },
      {
        ruleId: marketingRule.id,
        realmChannelId: instagramDM.id,
        payloadJson: { content: 'Special offer this week!' },
        status: 'failed',
        errorMessage: 'Rate limit exceeded',
        retryCount: 2,
        processingTime: 200,
      },
    ],
  });

  console.log('✓ Created 4 sample message logs');

  // Create a batch job
  const batchJob = await prisma.batchJob.create({
    data: {
      communityId: demoComm.id,
      name: 'Weekly Newsletter Batch',
      totalMessages: 100,
      processedCount: 100,
      successCount: 98,
      failedCount: 2,
      status: 'completed',
      startedAt: new Date(Date.now() - 3600000),
      completedAt: new Date(),
    },
  });

  console.log('✓ Created batch job example');

  // Create scheduled messages
  await prisma.messageSchedule.createMany({
    data: [
      {
        communityId: demoComm.id,
        templateId: maintenanceTemplate.id,
        content: 'Scheduled maintenance tonight',
        routingContext: { purpose: 'announcement' },
        scheduledFor: new Date(Date.now() + 86400000), // Tomorrow
        status: 'pending',
      },
      {
        communityId: demoComm.id,
        content: 'Monthly community update',
        routingContext: { purpose: 'announcement' },
        scheduledFor: new Date(Date.now() + 604800000), // Next week
        status: 'pending',
      },
    ],
  });

  console.log('✓ Created 2 scheduled messages');

  console.log('\n🎉 Phase 3 seed completed successfully!');
  console.log('\n📊 Summary:');
  console.log(`   Communities: 2`);
  console.log(`   Realm Channels: 5`);
  console.log(`   Channel Groups: 1`);
  console.log(`   Message Templates: 3`);
  console.log(`   Routing Rules: 5`);
  console.log(`   Webhook Endpoints: 2`);
  console.log(`   Message Logs: 4`);
  console.log(`   Batch Jobs: 1`);
  console.log(`   Scheduled Messages: 2`);
  console.log('\n💡 Try these API calls:');
  console.log(`   # List templates`);
  console.log(`   curl http://localhost:3000/api/templates?communityId=demo-community-001`);
  console.log(`\n   # Create batch job`);
  console.log(`   curl -X POST http://localhost:3000/api/batch -H "Content-Type: application/json" \\`);
  console.log(`     -d '{"communityId":"demo-community-001","messages":[...]}'`);
  console.log(`\n   # Route with template`);
  console.log(`   curl -X POST http://localhost:3000/api/route -H "Content-Type: application/json" \\`);
  console.log(`     -d '{"communityId":"demo-community-001","purpose":"announcement","content":"Hello!"}'`);
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
