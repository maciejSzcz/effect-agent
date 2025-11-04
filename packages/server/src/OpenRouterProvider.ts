import { LanguageModel } from "@effect/ai"
import * as Response from "@effect/ai/Response"
import { FetchHttpClient, HttpClient } from "@effect/platform"
import { Config, Context, Effect, Layer, Schema, Stream } from "effect"

/**
 * OpenRouter configuration service
 */
export class OpenRouterConfig extends Context.Tag("OpenRouterConfig")<
  OpenRouterConfig,
  {
    readonly apiKey: string
    readonly model: string
    readonly baseUrl?: string
  }
>() {}

/**
 * OpenRouter API response schemas
 */
const OpenRouterMessage = Schema.Struct({
  role: Schema.String,
  content: Schema.String
})

const OpenRouterChoice = Schema.Struct({
  message: OpenRouterMessage,
  finish_reason: Schema.optional(Schema.String)
})

const OpenRouterUsage = Schema.Struct({
  prompt_tokens: Schema.Number,
  completion_tokens: Schema.Number,
  total_tokens: Schema.Number
})

const OpenRouterResponse = Schema.Struct({
  id: Schema.String,
  choices: Schema.Array(OpenRouterChoice),
  usage: Schema.optional(OpenRouterUsage),
  model: Schema.String
})

/**
 * Creates a Language Model implementation for OpenRouter
 */
export const makeOpenRouterService = Effect.gen(function* () {
  const config = yield* OpenRouterConfig
  const httpClient = yield* HttpClient.HttpClient

  const generateText: LanguageModel.Service["generateText"] = (options) =>
    Effect.gen(function* () {
      // Convert prompt to messages format
      const prompt = typeof options.prompt === "string" ? options.prompt : String(options.prompt)

      const requestBody = {
        model: config.model,
        messages: [
          {
            role: "user",
            content: prompt
          }
        ]
      }

      // Make request to OpenRouter
      const response = yield* httpClient.post(
        `${config.baseUrl || "https://openrouter.ai/api/v1"}/chat/completions`,
        {
          headers: {
            "Authorization": `Bearer ${config.apiKey}`,
            "Content-Type": "application/json"
          },
          body: HttpClient.bodyJson(requestBody)
        }
      ).pipe(
        Effect.flatMap((res) => res.json),
        Effect.flatMap(Schema.decode(OpenRouterResponse))
      )

      const text = response.choices[0]?.message.content || ""
      const finishReason = response.choices[0]?.finish_reason || "stop"

      // Create response parts using the Response module
      const content: Array<Response.Part<{}>> = [
        Response.makePart("text", { text }),
        Response.makePart("finish", { finishReason: finishReason as any })
      ]

      return new LanguageModel.GenerateTextResponse(content)
    })

  const streamText: LanguageModel.Service["streamText"] = (options) =>
    Effect.gen(function* () {
      // For simplicity, fallback to non-streaming for now
      const response = yield* generateText(options)

      // Convert to stream
      return Stream.fromIterable(response.content)
    }).pipe(Stream.unwrap)

  const generateObject: LanguageModel.Service["generateObject"] = (options) =>
    Effect.gen(function* () {
      const textResponse = yield* generateText({ prompt: options.prompt })

      // Parse the JSON from the text response
      const parsed = yield* Effect.try({
        try: () => JSON.parse(textResponse.text),
        catch: () => new Error("Failed to parse JSON response")
      })

      // Decode using the provided schema
      const object = yield* Schema.decode(options.schema)(parsed)

      return new LanguageModel.GenerateObjectResponse({
        object,
        content: textResponse.content
      })
    })

  return LanguageModel.of({
    generateText,
    streamText,
    generateObject
  })
})

/**
 * Creates an OpenRouter configuration layer from environment variables
 */
export const OpenRouterConfigLive = Layer.effect(
  OpenRouterConfig,
  Effect.gen(function* () {
    const apiKey = yield* Config.string("OPENROUTER_API_KEY")
    const model = yield* Config.string("OPENROUTER_MODEL").pipe(
      Config.withDefault("anthropic/claude-3.5-sonnet")
    )

    return OpenRouterConfig.of({
      apiKey,
      model
    })
  })
)

/**
 * Default OpenRouter language model layer
 */
export const OpenRouterModelLive = Layer.effect(
  LanguageModel.LanguageModel,
  makeOpenRouterService
).pipe(
  Layer.provide(OpenRouterConfigLive),
  Layer.provide(FetchHttpClient.layer)
)

/**
 * OpenRouter language model layer that reads config from environment
 */
export const OpenRouterModelFromEnv = OpenRouterModelLive
