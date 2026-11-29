import axios from "axios";

const HTTP_SERVER = process.env.NEXT_PUBLIC_HTTP_SERVER;
const LAB6_API = `${HTTP_SERVER}/lab6`;
const TODOS_API = `${LAB6_API}/todos`;

export type Todo = {
  _id: string;
  title: string;
  completed: boolean;
};

export const fetchDatabaseStatus = async () => {
  const response = await axios.get(`${LAB6_API}/status`);
  return response.data;
};

export const fetchTodos = async () => {
  const response = await axios.get<Todo[]>(TODOS_API);
  return response.data;
};

export const fetchTodo = async (todoId: string) => {
  const response = await axios.get<Todo>(`${TODOS_API}/${todoId}`);
  return response.data;
};

export const createTodo = async (todo: Omit<Todo, "_id">) => {
  const response = await axios.post<Todo>(TODOS_API, todo);
  return response.data;
};

export const updateTodo = async (todo: Todo) => {
  const { _id, ...updates } = todo;

  const response = await axios.put(`${TODOS_API}/${_id}`, updates);

  return response.data;
};

export const deleteTodo = async (todoId: string) => {
  const response = await axios.delete(`${TODOS_API}/${todoId}`);

  return response.data;
};
