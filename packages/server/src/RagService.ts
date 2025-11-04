import { Context, Effect, Layer } from "effect"
import { Schema } from "effect"

// Document schema for RAG results
export class RagDocument extends Schema.Class<RagDocument>("RagDocument")({
  content: Schema.String,
  metadata: Schema.Record({ key: Schema.String, value: Schema.Unknown }).pipe(
    Schema.optionalWith({ default: () => ({}) })
  )
}) {}

// RAG Service interface
export class RagService extends Context.Tag("RagService")<
  RagService,
  {
    readonly search: (query: string, limit?: number) => Effect.Effect<ReadonlyArray<RagDocument>>
  }
>() {}

// Example in-memory implementation for demonstration
export const RagServiceLive = Layer.succeed(
  RagService,
  RagService.of({
    search: (query: string, limit: number = 5) =>
      Effect.succeed([
        new RagDocument({
          content: `Example document about ${query}. This is a sample implementation of RAG.`,
          metadata: {
            source: "example-db",
            relevanceScore: 0.95,
            timestamp: new Date().toISOString()
          }
        }),
        new RagDocument({
          content: `Additional context for ${query}. In a real implementation, this would search a vector database.`,
          metadata: {
            source: "example-db",
            relevanceScore: 0.87,
            timestamp: new Date().toISOString()
          }
        })
      ])
  })
)
