import { LanguageModel, Toolkit } from "@effect/ai"
import type { ChatMessage, ChatRequest } from "@template/domain/ChatApi"
import { Context, Effect, Layer, Stream } from "effect"
import { RagService, RagServiceLive } from "./RagService.js"
import { RagTool } from "./RagTool.js"

// Response type for chat completion
export interface ChatCompletionResult {
  readonly message: {
    readonly role: "assistant"
    readonly content: string
    readonly timestamp: string
  }
  readonly ragDocuments?: ReadonlyArray<{
    readonly content: string
    readonly metadata?: Record<string, unknown>
  }>
  readonly usage?: {
    readonly promptTokens: number
    readonly completionTokens: number
    readonly totalTokens: number
  }
}

// Chat Service interface
export class ChatService extends Context.Tag("ChatService")<
  ChatService,
  {
    readonly sendMessage: (
      request: ChatRequest
    ) => Effect.Effect<ChatCompletionResult>
    readonly streamMessage: (
      request: ChatRequest
    ) => Stream.Stream<string>
  }
>() {}

// Convert our ChatMessage array to prompt format
const convertMessagesToPrompt = (
  messages: ReadonlyArray<ChatMessage>
): string => {
  return messages
    .map((msg) => {
      const roleLabel = msg.role.toUpperCase()
      return `${roleLabel}: ${msg.content}`
    })
    .join("\n\n")
}

// Implementation of ChatService
export const ChatServiceLive = Layer.effect(
  ChatService,
  Effect.gen(function* () {
    const model = yield* LanguageModel.LanguageModel
    const ragService = yield* RagService

    // Create toolkit with RAG tool and handler
    const ragToolkit = Toolkit.make(RagTool)
    const toolkitWithHandler = yield* ragToolkit.toContext({
      search_knowledge_base: ({ query, limit }) =>
        Effect.gen(function* () {
          const documents = yield* ragService.search(query, limit ?? 5)
          return {
            documents: documents.map((doc) => ({
              content: doc.content,
              metadata: doc.metadata
            }))
          }
        })
    })

    const sendMessage = (
      request: ChatRequest
    ): Effect.Effect<ChatCompletionResult> =>
      Effect.gen(function* () {
        const prompt = convertMessagesToPrompt(request.messages)

        // Generate text with or without RAG toolkit
        const options = request.useRag
          ? { prompt, toolkit: toolkitWithHandler }
          : { prompt }

        const response = yield* model.generateText(options)

        // Extract RAG documents if tools were used
        const ragDocuments: ChatCompletionResult["ragDocuments"] =
          response.toolCalls && response.toolCalls.length > 0
            ? response.toolCalls.flatMap((call: any) => {
                if (
                  call.name === "search_knowledge_base" &&
                  call.result &&
                  typeof call.result === "object" &&
                  "documents" in call.result
                ) {
                  return (call.result as any).documents
                }
                return []
              })
            : undefined

        return {
          message: {
            role: "assistant" as const,
            content: response.text,
            timestamp: new Date().toISOString()
          },
          ragDocuments,
          usage: response.usage
            ? {
                promptTokens: response.usage.prompt,
                completionTokens: response.usage.completion,
                totalTokens: response.usage.total
              }
            : undefined
        }
      })

    const streamMessage = (
      request: ChatRequest
    ): Stream.Stream<string> =>
      Effect.gen(function* () {
        const prompt = convertMessagesToPrompt(request.messages)

        // Stream text with or without RAG toolkit
        const options = request.useRag
          ? { prompt, toolkit: toolkitWithHandler }
          : { prompt }

        const stream = yield* model.streamText(options)

        return stream.pipe(
          Stream.filter((event: any) => event._tag === "Text"),
          Stream.map((event: any) => event.text as string),
          Stream.filter((text: string) => text.length > 0)
        )
      }).pipe(Stream.unwrap)

    return ChatService.of({
      sendMessage,
      streamMessage
    })
  })
).pipe(Layer.provide(RagServiceLive))
