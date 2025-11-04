import type { Todo, TodoId } from "@template/domain/TodosApi"
import { useEffect, useState } from "react"
import { TodosClient } from "./TodosClient.js"
import { runEffect } from "./runtime.js"

function App() {
  const [newTodoText, setNewTodoText] = useState("")
  const [todos, setTodos] = useState<Todo[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isCreating, setIsCreating] = useState(false)
  const [isCompleting, setIsCompleting] = useState(false)
  const [isRemoving, setIsRemoving] = useState(false)

  const loadTodos = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const result = await runEffect(TodosClient.getAll)
      setTodos([...result])
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load todos")
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadTodos()
  }, [])

  const handleCreate = async () => {
    if (!newTodoText.trim() || isCreating) return
    setIsCreating(true)
    try {
      await runEffect(TodosClient.create(newTodoText))
      setNewTodoText("")
      await loadTodos()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create todo")
    } finally {
      setIsCreating(false)
    }
  }

  const handleComplete = async (id: TodoId) => {
    if (isCompleting) return
    setIsCompleting(true)
    try {
      await runEffect(TodosClient.complete(id))
      await loadTodos()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to complete todo")
    } finally {
      setIsCompleting(false)
    }
  }

  const handleRemove = async (id: TodoId) => {
    if (isRemoving) return
    setIsRemoving(true)
    try {
      await runEffect(TodosClient.remove(id))
      await loadTodos()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to remove todo")
    } finally {
      setIsRemoving(false)
    }
  }

  return (
    <div style={{ maxWidth: "800px", margin: "0 auto", padding: "2rem" }}>
      <h1>Todo App</h1>

      <div style={{ marginBottom: "2rem" }}>
        <input
          type="text"
          value={newTodoText}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNewTodoText(e.target.value)}
          onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => e.key === "Enter" && handleCreate()}
          placeholder="Add a new todo..."
          style={{
            padding: "0.5rem",
            fontSize: "1rem",
            width: "300px",
            marginRight: "0.5rem"
          }}
        />
        <button
          onClick={handleCreate}
          disabled={isCreating || !newTodoText.trim()}
          style={{
            padding: "0.5rem 1rem",
            fontSize: "1rem",
            cursor: isCreating ? "not-allowed" : "pointer"
          }}
        >
          {isCreating ? "Adding..." : "Add Todo"}
        </button>
      </div>

      {isLoading && <p>Loading todos...</p>}
      {error && (
        <p style={{ color: "red" }}>
          {error}. Make sure the server is running on port 3000.
        </p>
      )}
      {!isLoading && !error && (
        <div>
          {todos.length === 0 ? (
            <p>No todos yet. Add one above!</p>
          ) : (
            <ul style={{ listStyle: "none", padding: 0 }}>
              {todos.map((todo) => (
                <TodoItem
                  key={todo.id}
                  todo={todo}
                  onComplete={handleComplete}
                  onRemove={handleRemove}
                  isCompleting={isCompleting}
                  isRemoving={isRemoving}
                />
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}

function TodoItem({
  todo,
  onComplete,
  onRemove,
  isCompleting,
  isRemoving
}: {
  todo: Todo
  onComplete: (id: TodoId) => void
  onRemove: (id: TodoId) => void
  isCompleting: boolean
  isRemoving: boolean
}) {
  return (
    <li
      style={{
        display: "flex",
        alignItems: "center",
        padding: "1rem",
        marginBottom: "0.5rem",
        backgroundColor: "#f5f5f5",
        borderRadius: "4px",
        gap: "1rem"
      }}
    >
      <input
        type="checkbox"
        checked={todo.done}
        onChange={() => onComplete(todo.id)}
        disabled={isCompleting}
        style={{ cursor: isCompleting ? "not-allowed" : "pointer" }}
      />
      <span
        style={{
          flex: 1,
          textDecoration: todo.done ? "line-through" : "none",
          opacity: todo.done ? 0.6 : 1
        }}
      >
        {todo.text}
      </span>
      <button
        onClick={() => onRemove(todo.id)}
        disabled={isRemoving}
        style={{
          padding: "0.25rem 0.5rem",
          cursor: isRemoving ? "not-allowed" : "pointer",
          backgroundColor: "#ff4444",
          color: "white",
          border: "none",
          borderRadius: "4px"
        }}
      >
        {isRemoving ? "..." : "Delete"}
      </button>
    </li>
  )
}

export default App

