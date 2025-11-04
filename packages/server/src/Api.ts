import { HttpApiBuilder } from "@effect/platform"
import { ChatApi } from "@template/domain/ChatApi"
import { TodosApi } from "@template/domain/TodosApi"
import { Effect, Layer } from "effect"
import { ChatApiHandlerLive } from "./ChatApi.js"
import { ChatServiceLive } from "./ChatService.js"
import { RagServiceLive } from "./RagService.js"
import { TodosRepository } from "./TodosRepository.js"

const TodosApiLive = HttpApiBuilder.group(TodosApi, "todos", (handlers) =>
  Effect.gen(function*() {
    const todos = yield* TodosRepository
    return handlers
      .handle("getAllTodos", () => todos.getAll)
      .handle("getTodoById", ({ path: { id } }) => todos.getById(id))
      .handle("createTodo", ({ payload: { text } }) => todos.create(text))
      .handle("completeTodo", ({ path: { id } }) => todos.complete(id))
      .handle("removeTodo", ({ path: { id } }) => todos.remove(id))
  }))

// Combined API with both Todos and Chat
const CombinedApi = TodosApi.add(ChatApi)

export const ApiLive = HttpApiBuilder.api(CombinedApi).pipe(
  Layer.provide(TodosApiLive),
  Layer.provide(ChatApiHandlerLive),
  Layer.provide(ChatServiceLive),
  Layer.provide(RagServiceLive)
)
