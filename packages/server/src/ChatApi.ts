import { HttpApiBuilder } from "@effect/platform"
import { ChatApi, ChatChunk, ChatResponse } from "@template/domain/ChatApi"
import { Effect, Layer, Stream } from "effect"
import { ChatService } from "./ChatService.js"

const ChatApiLive = HttpApiBuilder.group(ChatApi, "chat", (handlers) =>
  Effect.gen(function* () {
    const chatService = yield* ChatService

    return handlers
      .handle("sendMessage", ({ payload }) =>
        Effect.gen(function* () {
          const result = yield* chatService.sendMessage(payload)

          return new ChatResponse({
            message: {
              role: "assistant",
              content: result.message.content,
              timestamp: result.message.timestamp
            },
            ragDocuments: result.ragDocuments,
            usage: result.usage
          })
        })
      )
      .handle("streamMessage", ({ payload }) =>
        Effect.gen(function* () {
          const stream = chatService.streamMessage(payload)

          return stream.pipe(
            Stream.map(
              (delta) =>
                new ChatChunk({
                  delta,
                  done: false
                })
            ),
            Stream.concat(
              Stream.make(
                new ChatChunk({
                  delta: "",
                  done: true
                })
              )
            )
          )
        })
      )
  })
)

export const ChatApiHandlerLive = HttpApiBuilder.api(ChatApi).pipe(
  Layer.provide(ChatApiLive)
)
