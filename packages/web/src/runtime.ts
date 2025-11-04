import { Effect, Layer, ManagedRuntime } from "effect"
import { BrowserHttpClient } from "@effect/platform-browser"
import { TodosClient } from "./TodosClient.js"

const AppLive = TodosClient.Default.pipe(
  Layer.provide(BrowserHttpClient.layer)
)

export const runtime = ManagedRuntime.make(AppLive)

export const runEffect = <A, E>(effect: Effect.Effect<A, E, TodosClient>) =>
  runtime.runPromise(effect)
