# OpenAI API Documentation

## Authentication

Authentication to the OpenAI API is performed using Bearer token authentication. All API requests should include your API key in the Authorization header:

```bash
Authorization: Bearer sk-your-api-key
```

## Available Models

### GPT-4 Models
- **gpt-4-turbo-preview**: Latest GPT-4 model with improved capabilities
- **gpt-4**: Base GPT-4 model
- **gpt-4-vision-preview**: GPT-4 with vision capabilities

### GPT-3.5 Models
- **gpt-3.5-turbo**: Most capable GPT-3.5 model, optimized for chat
- **gpt-3.5-turbo-16k**: Same capabilities as standard but with 16k context

### Other Models
- **dall-e-3**: Latest DALL·E model for image generation
- **dall-e-2**: Previous DALL·E model
- **whisper-1**: Speech to text model
- **tts-1**: Text to speech model
- **embeddings-3-small/large**: Text embedding models

## Core API Endpoints

### Chat Completions
```http
POST https://api.openai.com/v1/chat/completions
```

Example request:
```json
{
  "model": "gpt-4-turbo-preview",
  "messages": [
    {"role": "system", "content": "You are a helpful assistant."},
    {"role": "user", "content": "Hello!"}
  ],
  "temperature": 0.7
}
```

### Image Generation (DALL·E)
```http
POST https://api.openai.com/v1/images/generations
```

Example request:
```json
{
  "model": "dall-e-3",
  "prompt": "A cute baby sea otter",
  "n": 1,
  "size": "1024x1024"
}
```

### Audio Transcription
```http
POST https://api.openai.com/v1/audio/transcriptions
```

Multipart form data with:
- `file`: The audio file to transcribe
- `model`: "whisper-1"

## Pricing (as of 2024)

### GPT-4 Turbo
- Input: $0.01 / 1K tokens
- Output: $0.03 / 1K tokens

### GPT-3.5 Turbo
- Input: $0.0005 / 1K tokens
- Output: $0.0015 / 1K tokens

### DALL·E 3
- Standard (1024×1024): $0.040 / image
- HD (1024×1024): $0.080 / image

## Best Practices

1. **Rate Limiting**
   - Implement exponential backoff for retry logic
   - Monitor rate limits in API responses
   - Use streaming for long responses

2. **Error Handling**
   - Handle common HTTP status codes:
     - 401: Invalid authentication
     - 429: Rate limit exceeded
     - 500: Server error
   - Implement proper error recovery

3. **Cost Optimization**
   - Use cheaper models when possible
   - Implement token counting
   - Set maximum token limits
   - Use caching where appropriate

4. **Security**
   - Never expose API keys in client-side code
   - Rotate API keys regularly
   - Use environment variables for key storage
   - Implement proper access controls

## Code Examples

### Python
```python
from openai import OpenAI

client = OpenAI(api_key='your-api-key')

response = client.chat.completions.create(
    model="gpt-4-turbo-preview",
    messages=[
        {"role": "system", "content": "You are a helpful assistant."},
        {"role": "user", "content": "Hello!"}
    ]
)

print(response.choices[0].message.content)
```

### Node.js
```javascript
import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: 'your-api-key'
});

async function main() {
  const completion = await openai.chat.completions.create({
    model: "gpt-4-turbo-preview",
    messages: [
      {"role": "system", "content": "You are a helpful assistant."},
      {"role": "user", "content": "Hello!"}
    ]
  });

  console.log(completion.choices[0].message.content);
}

main();
```

## Important Notes

1. **API Keys**
   - Keep API keys secure
   - Use separate API keys for development and production
   - Monitor usage and set up billing alerts

2. **Model Selection**
   - GPT-4 for complex tasks
   - GPT-3.5 for simpler tasks and cost optimization
   - Consider fine-tuning for specific use cases

3. **Context Length**
   - GPT-4 Turbo: Up to 128K tokens
   - GPT-3.5 Turbo: Up to 16K tokens
   - Monitor token usage to prevent truncation

4. **Response Handling**
   - Always handle API errors gracefully
   - Implement proper timeout handling
   - Consider implementing retry logic

## Resources

- [OpenAI API Reference](https://platform.openai.com/docs/api-reference)
- [OpenAI Cookbook](https://github.com/openai/openai-cookbook)
- [OpenAI Developer Forum](https://community.openai.com/)
- [API Status Page](https://status.openai.com/)

## Updates and Changes

OpenAI frequently updates their models and API. Keep track of:
- Model deprecation notices
- New model releases
- Pricing changes
- API endpoint changes

Last updated: February 2024
