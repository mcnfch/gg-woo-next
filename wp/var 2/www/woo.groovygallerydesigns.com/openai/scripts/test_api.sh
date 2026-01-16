#!/bin/bash

# Load API key from .env file
API_KEY=$(grep OPENAI_API_KEY ../.env | cut -d '"' -f 2)

echo "Testing OpenAI API with curl..."
curl https://api.openai.com/v1/models \
  -H "Authorization: Bearer $API_KEY" \
  -H "Content-Type: application/json"
