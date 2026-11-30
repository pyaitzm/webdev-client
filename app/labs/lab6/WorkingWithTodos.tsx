"use client";

import { useEffect, useState } from "react";
import { FaTrash } from "react-icons/fa";
import * as client from "./client";
import type { Todo } from "./client";

export default function WorkingWithTodos() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");

  const fetchTodos = async () => {
    try {
      setTodos(await client.fetchTodos());
    } catch {
      setError("Unable to retrieve todos");
    }
  };

  const createTodo = async () => {
    if (!title.trim()) return;

    try {
      setError("");

      const newTodo = await client.createTodo({
        title: title.trim(),
        completed: false,
      });

      setTodos([...todos, newTodo]);
      setTitle("");
    } catch {
      setError("Unable to create todo");
    }
  };

  const updateTodo = async (todo: Todo) => {
    try {
      setError("");
      await client.updateTodo(todo);

      setTodos(todos.map((t) => (t._id === todo._id ? todo : t)));
    } catch {
      setError("Unable to update todo");
    }
  };

  const deleteTodo = async (todoId: string) => {
    try {
      setError("");
      await client.deleteTodo(todoId);

      setTodos(todos.filter((t) => t._id !== todoId));
    } catch {
      setError("Unable to delete todo");
    }
  };

  useEffect(() => {
    fetchTodos();
  }, []);

  return (
    <div id="wd-working-with-todos">
      <h3>Working with MongoDB Todos</h3>

      <div className="mb-3 flex gap-2">
        <input
          id="wd-todo-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="New todo title"
          className="rounded border px-2 py-1"
        />

        <button
          id="wd-add-todo"
          onClick={createTodo}
          className="rounded bg-green-600 px-3 py-1 text-white"
        >
          Add Todo
        </button>
      </div>

      {error && (
        <p role="alert" className="text-red-600">
          {error}
        </p>
      )}

      <ul>
        {todos.map((todo) => (
          <li key={todo._id} className="mb-2 flex items-center gap-2">
            <input
              type="checkbox"
              checked={todo.completed}
              onChange={(e) =>
                updateTodo({
                  ...todo,
                  completed: e.target.checked,
                })
              }
            />

            <span className={todo.completed ? "line-through" : ""}>
              {todo.title}
            </span>

            <button
              onClick={() => deleteTodo(todo._id)}
              aria-label={`Delete ${todo.title}`}
              className="text-red-600"
            >
              <FaTrash />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
