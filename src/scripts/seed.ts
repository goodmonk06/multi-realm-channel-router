import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  // Clean existing data
  await prisma.routedMessageLog.deleteMany({});
  await prisma.routingRule.deleteMany({});
  await prisma.realmChannel.deleteMany({});

  console.log('✓ Cleaned existing data');

  const communityId = 'demo-community-001';

  // Create realm channels
  const discordGeneral = await prisma.realmChannel.create({
    data: {
      communityId,
      realmType: 'discord',
      externalChannelId: '1234567890',
      label: 'Discord - General Announcements',
      metaJson: {
        serverName: 'Demo Server',
        channelName: 'announcements',
      },
    },
  });

  const discordDev = await prisma.realmChannel.create({
    data: {
      communityId,
      realmType: 'discord',
      externalChannelId: '9876543210',
      label: 'Discord - Dev Updates',
      metaJson: {
        serverName: 'Demo Server',
        channelName: 'dev-updates',
      },
    },
  });

  const slackGeneral = await prisma.realmChannel.create({
    data: {
      communityId,
      realmType: 'slack',
      externalChannelId: 'C01234ABCDE',
      label: 'Slack - General',
      metaJson: {
        workspaceName: 'Demo Workspace',
      },
    },
  });

  const lineGroup = await prisma.realmChannel.create({
    data: {
      communityId,
      realmType: 'line',
      externalChannelId: 'U1234567890abcdef',
      label: 'LINE - Community Group',
      metaJson: {
        groupName: 'Demo Community',
      },
    },
  });

  const instagramDM = await prisma.realmChannel.create({
    data: {
      communityId,
      realmType: 'instagram',
      externalChannelId: 'ig_user_12345',
      label: 'Instagram - Official Account',
      metaJson: {
        username: '@demo_community',
      },
    },
  });

  console.log('✓ Created 5 realm channels');

  // Create routing rules
  const announcementRule = await prisma.routingRule.create({
    data: {
      communityId,
      key: 'general-announcement',
      description: 'Route general announcements to Discord and Slack',
      criteriaJson: {
        purpose: 'announcement',
      },
      targetRealmChannelId: discordGeneral.id,
      priority: 100,
      isActive: true,
    },
  });

  const devUpdateRule = await prisma.routingRule.create({
    data: {
      communityId,
      key: 'dev-update',
      description: 'Route development updates to Discord dev channel',
      criteriaJson: {
        purpose: 'dev-update',
      },
      targetRealmChannelId: discordDev.id,
      priority: 90,
      isActive: true,
    },
  });

  const memberNotificationRule = await prisma.routingRule.create({
    data: {
      communityId,
      key: 'member-notification',
      description: 'Route member-specific notifications to LINE',
      criteriaJson: {
        purpose: 'notification',
        audienceType: 'members',
      },
      targetRealmChannelId: lineGroup.id,
      priority: 80,
      isActive: true,
    },
  });

  const marketingRule = await prisma.routingRule.create({
    data: {
      communityId,
      key: 'marketing-campaign',
      description: 'Route marketing content to Instagram',
      criteriaJson: {
        purpose: 'marketing',
      },
      targetRealmChannelId: instagramDM.id,
      priority: 70,
      isActive: true,
    },
  });

  const fallbackRule = await prisma.routingRule.create({
    data: {
      communityId,
      key: 'fallback-default',
      description: 'Fallback rule - route everything else to Slack',
      criteriaJson: {},
      targetRealmChannelId: slackGeneral.id,
      priority: 0,
      isActive: true,
    },
  });

  console.log('✓ Created 5 routing rules');

  // Create some sample message logs
  await prisma.routedMessageLog.createMany({
    data: [
      {
        ruleId: announcementRule.id,
        realmChannelId: discordGeneral.id,
        payloadJson: {
          content: 'Welcome to our new community platform!',
          timestamp: new Date().toISOString(),
        },
        status: 'success',
      },
      {
        ruleId: devUpdateRule.id,
        realmChannelId: discordDev.id,
        payloadJson: {
          content: 'New API endpoints deployed to production',
          timestamp: new Date().toISOString(),
        },
        status: 'success',
      },
      {
        ruleId: memberNotificationRule.id,
        realmChannelId: lineGroup.id,
        payloadJson: {
          content: 'Your monthly report is ready',
          timestamp: new Date().toISOString(),
        },
        status: 'success',
      },
    ],
  });

  console.log('✓ Created 3 sample message logs');

  console.log('\n🎉 Seed completed successfully!');
  console.log('\n📊 Summary:');
  console.log(`   Community ID: ${communityId}`);
  console.log(`   Realm Channels: 5`);
  console.log(`   Routing Rules: 5`);
  console.log(`   Sample Logs: 3`);
  console.log('\n💡 Example API call:');
  console.log(`   curl -X POST http://localhost:3000/api/route \\
     -H "Content-Type: application/json" \\
     -d '{
       "communityId": "${communityId}",
       "purpose": "announcement",
       "content": "Hello from the routing system!"
     }'`);
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
