import { Router } from "express";
import { createTodo, deleteTodo, getTodos, updateTodo, getMyTodo } from "../controller/todo.controller.js";
import { authMiddleware } from "../middleware/auth.middleware.js";
const todoRoutes = Router();


// base_url/todo/
todoRoutes.post("/",authMiddleware,createTodo)  // --> route_name + controller function
// base_url/todo/  --> sabai document timlai dine vayo
todoRoutes.get("/",authMiddleware,getTodos)  // --> route_name + controller function
// base_url/todo/mine  --> afno matra document timlai dine vayo
todoRoutes.get("/mine", authMiddleware, getMyTodo)  // --> route_name + controller function
//base_url/todo/:id
todoRoutes.patch("/:id",updateTodo)  // --> route_name + controller function
// base_url/todo/:id
todoRoutes.delete("/:id", deleteTodo)  // --> route_name + controller function

export default todoRoutes;