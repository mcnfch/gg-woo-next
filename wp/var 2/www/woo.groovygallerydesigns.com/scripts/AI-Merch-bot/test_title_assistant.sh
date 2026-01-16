#!/bin/bash

# Load environment variables
source ./.env

# Image URL from test_data.json
IMAGE_URL="https://ggbe.groovygallerydesigns.com/wp-content/uploads/2025/04/kf-S656a97e1b4fb43a6a645622ab4cef08eF.webp"

# Step 1: Create a thread
echo "Creating thread..."
THREAD_RESPONSE=$(curl -s https://api.openai.com/v1/threads \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $OPENAI_API_KEY" \
  -H "OpenAI-Beta: assistants=v1" \
  -d '{}')

THREAD_ID=$(echo $THREAD_RESPONSE | grep -o '"id":"[^"]*"' | cut -d'"' -f4)
echo "Thread created with ID: $THREAD_ID"

# Step 2: Add a message with the image
echo "Adding message with image..."
MESSAGE_PAYLOAD=$(cat <<EOF
{
  "role": "user",
  "content": [
    {
      "type": "text",
      "text": "$TITLE_PROMPT"
    },
    {
      "type": "image_url",
      "image_url": {
        "url": "$IMAGE_URL",
        "detail": "high"
      }
    }
  ]
}
EOF
)

curl -s https://api.openai.com/v1/threads/$THREAD_ID/messages \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $OPENAI_API_KEY" \
  -H "OpenAI-Beta: assistants=v1" \
  -d "$MESSAGE_PAYLOAD" > /dev/null

# Step 3: Run the assistant
echo "Running the title assistant..."
RUN_RESPONSE=$(curl -s https://api.openai.com/v1/threads/$THREAD_ID/runs \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $OPENAI_API_KEY" \
  -H "OpenAI-Beta: assistants=v1" \
  -d "{\"assistant_id\": \"$TITLE_ASSISTANT_ID\"}")

RUN_ID=$(echo $RUN_RESPONSE | grep -o '"id":"[^"]*"' | cut -d'"' -f4)
echo "Run created with ID: $RUN_ID"

# Step 4: Poll until the run completes
echo "Waiting for the assistant to complete..."
while true; do
  POLL_RESPONSE=$(curl -s https://api.openai.com/v1/threads/$THREAD_ID/runs/$RUN_ID \
    -H "Authorization: Bearer $OPENAI_API_KEY" \
    -H "OpenAI-Beta: assistants=v1")
  
  STATUS=$(echo $POLL_RESPONSE | grep -o '"status":"[^"]*"' | cut -d'"' -f4)
  echo "Current status: $STATUS"
  
  if [[ "$STATUS" == "completed" ]]; then
    break
  elif [[ "$STATUS" == "failed" ]] || [[ "$STATUS" == "cancelled" ]] || [[ "$STATUS" == "expired" ]]; then
    echo "Run failed with status: $STATUS"
    exit 1
  fi
  
  sleep 2
done

# Step 5: Retrieve the messages
echo "Retrieving assistant's response..."
MESSAGES_RESPONSE=$(curl -s https://api.openai.com/v1/threads/$THREAD_ID/messages \
  -H "Authorization: Bearer $OPENAI_API_KEY" \
  -H "OpenAI-Beta: assistants=v1")

# Extract the most recent assistant message
ASSISTANT_MESSAGE=$(echo $MESSAGES_RESPONSE | grep -o '"role":"assistant"[^}]*"content":\[\{"type":"text","text":\{"value":"[^"]*' | head -1 | grep -o '"value":"[^"]*' | cut -d'"' -f4)

echo "Assistant's response:"
echo "$ASSISTANT_MESSAGE"

# Try to parse the JSON response
echo "Trying to extract JSON..."
echo "$ASSISTANT_MESSAGE" | grep -o '{.*}' | jq .
