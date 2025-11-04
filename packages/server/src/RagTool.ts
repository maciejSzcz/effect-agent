import { Tool } from "@effect/ai"
import { Effect, Schema } from "effect"
import { RagService } from "./RagService.js"

// Create the RAG tool for AI Toolkit
export const RagTool = Tool.make("search_knowledge_base", {
  description:
    "Search the knowledge base for relevant information. Use this when you need to retrieve specific information or context to answer the user's question accurately.",
  parameters: {
    query: Schema.String.annotations({
      description: "The search query to find relevant documents"
    }),
    limit: Schema.Number.pipe(
      Schema.optionalWith({ default: () => 5 })
    ).annotations({
      description: "Maximum number of documents to return (default: 5)"
    })
  },
  success: Schema.Struct({
    documents: Schema.Array(
      Schema.Struct({
        content: Schema.String,
        metadata: Schema.Record({ key: Schema.String, value: Schema.Unknown })
      })
    )
  }),
  dependencies: [RagService]
})

export const makeRagTool = Effect.succeed(RagTool)
