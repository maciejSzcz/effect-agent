import { HttpApi, HttpApiEndpoint, HttpApiGroup } from "@effect/platform"
import { Schema } from "effect"

// Chat message role
export const ChatRole = Schema.Literal("user", "assistant", "system")
export type ChatRole = typeof ChatRole.Type

// Chat message schema
export class ChatMessage extends Schema.Class<ChatMessage>("ChatMessage")({
  role: ChatRole,
  content: Schema.NonEmptyTrimmedString,
  timestamp: Schema.String.pipe(Schema.optional)
}) {}

// Chat request payload
export class ChatRequest extends Schema.Class<ChatRequest>("ChatRequest")({
  messages: Schema.Array(ChatMessage),
  model: Schema.String.pipe(Schema.optional),
  useRag: Schema.Boolean.pipe(Schema.optionalWith({ default: () => true }))
}) {}

// Chat response
export class ChatResponse extends Schema.Class<ChatResponse>("ChatResponse")({
  message: ChatMessage,
  ragDocuments: Schema.Array(Schema.Struct({
    content: Schema.String,
    metadata: Schema.Record({ key: Schema.String, value: Schema.Unknown }).pipe(Schema.optional)
  })).pipe(Schema.optional),
  usage: Schema.Struct({
    promptTokens: Schema.Number,
    completionTokens: Schema.Number,
    totalTokens: Schema.Number
  }).pipe(Schema.optional)
}) {}

// Streaming chat chunk
export class ChatChunk extends Schema.Class<ChatChunk>("ChatChunk")({
  delta: Schema.String,
  done: Schema.Boolean
}) {}

// Errors
export class ChatError extends Schema.TaggedError<ChatError>()("ChatError", {
  message: Schema.String
}) {}

// Chat API Group
export class ChatApiGroup extends HttpApiGroup.make("chat")
  .add(
    HttpApiEndpoint.post("sendMessage", "/chat")
      .addSuccess(ChatResponse)
      .addError(ChatError, { status: 500 })
      .setPayload(ChatRequest)
  )
  .add(
    HttpApiEndpoint.post("streamMessage", "/chat/stream")
      .addSuccess(Schema.Array(ChatChunk))
      .addError(ChatError, { status: 500 })
      .setPayload(ChatRequest)
  )
{}

export class ChatApi extends HttpApi.make("chatApi").add(ChatApiGroup) {}
