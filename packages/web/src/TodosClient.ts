import { HttpApiClient } from "@effect/platform"
import type { TodoId } from "@template/domain/TodosApi"
import { TodosApi } from "@template/domain/TodosApi"
import { Effect } from "effect"

export class TodosClient extends Effect.Service<TodosClient>()("web/TodosClient", {
  accessors: true,
  effect: Effect.gen(function*() {
    const client = yield* HttpApiClient.make(TodosApi, {
      baseUrl: "/api"
    })

    const getAll = client.todos.getAllTodos()

    function getById(id: TodoId) {
      return client.todos.getTodoById({ path: { id } })
    }

    function create(text: string) {
      return client.todos.createTodo({ payload: { text } })
    }

    function complete(id: TodoId) {
      return client.todos.completeTodo({ path: { id } })
    }

    function remove(id: TodoId) {
      return client.todos.removeTodo({ path: { id } })
    }

    return {
      getAll,
      getById,
      create,
      complete,
      remove
    } as const
  })
}) {}

