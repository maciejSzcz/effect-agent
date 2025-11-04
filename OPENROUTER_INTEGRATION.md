# OpenRouter Integration Status

## Overview

This document describes the OpenRouter integration for the effect-agent project. The integration connects the chat and RAG services with OpenRouter's API to provide AI capabilities.

## What Has Been Completed

### 1. Project Structure ✅

The project is organized as a monorepo with three packages:
- **domain**: Shared types and API definitions
- **server**: Backend with RAG and Chat services
- **web**: React frontend

### 2. RAG Service Implementation ✅

**File**: `packages/server/src/RagService.ts`

- `RagDocument`: Schema-validated document class with content and metadata
- `RagService`: Service interface for searching the knowledge base
- `RagServiceLive`: Example in-memory implementation (ready to be replaced with vector DB)

**File**: `packages/server/src/RagTool.ts`

- Creates an AI tool that the language model can call
- Tool name: `search_knowledge_base`
- Accepts query string and optional limit parameter
- Returns structured documents with metadata

### 3. Chat Service Implementation ✅

**File**: `packages/server/src/ChatService.ts`

- `ChatService`: Service interface with sendMessage and streamMessage methods
- `ChatServiceLive`: Implementation using @effect/ai LanguageModel abstraction
- Converts chat messages to prompts
- Integrates RAG toolkit for knowledge base search
- Extracts RAG documents from tool calls
- Returns structured responses with usage statistics

**File**: `packages/server/src/ChatApi.ts`

- HTTP endpoint handlers
- `POST /chat`: Send message and get complete response
- `POST /chat/stream`: Stream message responses

### 4. OpenRouter Provider (In Progress) ⚠️

**File**: `packages/server/src/OpenRouterProvider.ts`

Created a custom OpenRouter provider that implements the `@effect/ai` LanguageModel interface:

- `OpenRouterConfig`: Configuration service for API key and model selection
- `makeOpenRouterService`: Creates a LanguageModel service implementation
- `OpenRouterConfigLive`: Layer that reads configuration from environment variables
- `OpenRouterModelLive`: Complete layer providing the LanguageModel service

### 5. Environment Configuration ✅

**File**: `.env.example`

```bash
# Required: Your OpenRouter API key
OPENROUTER_API_KEY=your-api-key-here

# Optional: Model to use (defaults to anthropic/claude-3.5-sonnet)
OPENROUTER_MODEL=anthropic/claude-3.5-sonnet
```

### 6. Server Integration ✅

**File**: `packages/server/src/server.ts`

- Integrated `OpenRouterModelFromEnv` layer into the HTTP server
- Layer composition provides all dependencies: API, Todos, OpenRouter, HTTP Server

### 7. Documentation ✅

**File**: `README.md` - Updated with:
- Setup instructions
- Environment configuration
- How to start the server

## Current Issues

### TypeScript Compilation Errors

The OpenRouter provider has some TypeScript errors due to `@effect/ai` API changes:

1. **HTTP Client API**: The HttpClient API has changed in recent versions
   - Need to use correct method for JSON body serialization
   - Need to use correct response parsing methods

2. **Response Part Creation**: The Response module structure needs adjustment
   - `FinishPart` requires `reason` property (not `finishReason`)
   - `FinishPart` requires `usage` object with correct structure
   - Need to properly create response parts using `Response.makePart`

3. **LanguageModel Service**: Missing implementation details
   - `LanguageModel.of` doesn't exist - need different constructor
   - Type inference issues with generic constraints

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                     CLIENT (React Web)                       │
│  - Chat UI (to be implemented)                              │
└──────────────────────┬──────────────────────────────────────┘
                       │ HTTP
┌──────────────────────▼──────────────────────────────────────┐
│              SERVER (Node.js + Effect)                       │
├──────────────────────────────────────────────────────────────┤
│ HTTP APIs:                                                   │
│  ├─ Chat API (/chat, /chat/stream) ✅                       │
│  └─ Todos API (/todos) ✅                                   │
├──────────────────────────────────────────────────────────────┤
│ Chat Service: ✅                                             │
│  ├─ LanguageModel (from OpenRouterProvider) ⚠️             │
│  ├─ Toolkit (RAG integration) ✅                            │
│  │   └─ RagTool (search_knowledge_base) ✅                  │
│  └─ RagService (mock implementation) ✅                      │
├──────────────────────────────────────────────────────────────┤
│ OpenRouter Integration: ⚠️                                  │
│  ├─ OpenRouterConfig (env-based config) ✅                  │
│  ├─ makeOpenRouterService (HTTP client) ⚠️                 │
│  └─ Model: anthropic/claude-3.5-sonnet ✅                   │
└──────────────────────────────────────────────────────────────┘
                       │
┌──────────────────────▼──────────────────────────────────────┐
│              OpenRouter API                                  │
│  https://openrouter.ai/api/v1/chat/completions             │
└─────────────────────────────────────────────────────────────┘
```

## Next Steps to Complete Integration

### 1. Fix OpenRouter Provider TypeScript Errors

The provider needs updates to work with the current @effect/ai API:

```typescript
// TODO: Update HTTP client usage
// Current @effect/platform uses different API for JSON bodies
// Need to import HttpBody and use HttpBody.json()

// TODO: Fix Response parts creation
// FinishPart needs proper structure:
// Response.makePart("finish", {
//   reason: "stop",
//   usage: { prompt: 10, completion: 20 }
// })

// TODO: Fix LanguageModel service creation
// May need to return raw service object instead of using .of()
```

### 2. Test the Integration

Once compilation errors are fixed:

```bash
# Copy environment template
cp .env.example .env

# Add your OpenRouter API key
# OPENROUTER_API_KEY=sk-or-...

# Start the server
pnpm --filter @template/server tsx src/server.ts

# Test the chat endpoint
curl -X POST http://localhost:3000/chat \
  -H "Content-Type: application/json" \
  -d '{
    "messages": [{"role": "user", "content": "Hello!"}],
    "useRag": false
  }'
```

### 3. Implement Real RAG

Replace the mock RagService with actual vector database:

**Options**:
- Pinecone
- Weaviate
- Qdrant
- ChromaDB

**Implementation**:
1. Add vector database client package
2. Implement document embedding (using OpenRouter or dedicated embedding model)
3. Update `RagServiceLive` to query vector database
4. Add document ingestion functionality

### 4. Add Streaming Support

Implement proper streaming in OpenRouter provider:
- Parse Server-Sent Events (SSE) from OpenRouter
- Convert to Effect Stream
- Emit text deltas progressively

### 5. Build Frontend

Create React components for chat interface:
- Message list component
- Input component with send button
- Streaming message display
- RAG document display (show sources)

## API Reference

### Chat Request

```typescript
interface ChatRequest {
  messages: Array<{
    role: "user" | "assistant" | "system"
    content: string
    timestamp: string
  }>
  model?: string
  useRag?: boolean
}
```

### Chat Response

```typescript
interface ChatResponse {
  message: {
    role: "assistant"
    content: string
    timestamp: string
  }
  ragDocuments?: Array<{
    content: string
    metadata?: Record<string, unknown>
  }>
  usage?: {
    promptTokens: number
    completionTokens: number
    totalTokens: number
  }
}
```

## Available Models (via OpenRouter)

- `anthropic/claude-3.5-sonnet` (default)
- `anthropic/claude-3-opus`
- `openai/gpt-4-turbo`
- `openai/gpt-3.5-turbo`
- `google/gemini-pro-1.5`
- `meta-llama/llama-3.1-70b-instruct`

See [OpenRouter Models](https://openrouter.ai/docs#models) for full list.

## Resources

- [Effect Documentation](https://effect.website)
- [@effect/ai Documentation](https://effect.website/docs/ai)
- [OpenRouter API Documentation](https://openrouter.ai/docs)
- [Effect Discord](https://discord.gg/effect-ts)

## Contributing

To contribute to this integration:

1. Fix the TypeScript compilation errors in `OpenRouterProvider.ts`
2. Test with real API calls
3. Add error handling and retry logic
4. Implement streaming support
5. Add comprehensive tests
6. Update documentation

## License

MIT
