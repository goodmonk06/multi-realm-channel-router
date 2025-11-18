#!/bin/bash
# Test API script - demonstrates API usage

API_URL="http://localhost:3000"
COMMUNITY_ID="demo-community-001"

echo "🧪 Testing Multi-Realm Channel Router API"
echo "=========================================="
echo ""

# Test 1: Health Check
echo "1️⃣  Testing health endpoint..."
curl -s $API_URL/health | jq '.'
echo ""

# Test 2: List Channels
echo "2️⃣  Listing realm channels..."
curl -s "$API_URL/api/channels?communityId=$COMMUNITY_ID" | jq '.'
echo ""

# Test 3: List Rules
echo "3️⃣  Listing routing rules..."
curl -s "$API_URL/api/rules?communityId=$COMMUNITY_ID" | jq '.'
echo ""

# Test 4: Route an announcement
echo "4️⃣  Routing an announcement message..."
curl -s -X POST $API_URL/api/route \
  -H "Content-Type: application/json" \
  -d "{
    \"communityId\": \"$COMMUNITY_ID\",
    \"purpose\": \"announcement\",
    \"content\": \"Test announcement from API test script\"
  }" | jq '.'
echo ""

# Test 5: Route a dev update
echo "5️⃣  Routing a dev update message..."
curl -s -X POST $API_URL/api/route \
  -H "Content-Type: application/json" \
  -d "{
    \"communityId\": \"$COMMUNITY_ID\",
    \"purpose\": \"dev-update\",
    \"content\": \"New features deployed to production\"
  }" | jq '.'
echo ""

# Test 6: Get stats
echo "6️⃣  Getting routing statistics..."
curl -s "$API_URL/api/stats/$COMMUNITY_ID" | jq '.'
echo ""

# Test 7: Get logs
echo "7️⃣  Getting message logs..."
curl -s "$API_URL/api/logs?communityId=$COMMUNITY_ID&limit=5" | jq '.'
echo ""

echo "✅ API tests completed!"
