import express from "express";
import { protectRoute } from "../middleware/auth.js";
import {
    getMessages, getUsersForSidebar, markMessageAsSeen, sendMessage,
    deleteMessage, deleteChat, validateId,
} from "../controllers/messageController.js";

const messageRouter = express.Router();
messageRouter.use(protectRoute);
messageRouter.param("id", validateId);
messageRouter.get("/users", getUsersForSidebar);
messageRouter.get("/:id", getMessages);
messageRouter.post("/send/:id", sendMessage);
messageRouter.put("/mark/:id", markMessageAsSeen);
messageRouter.delete("/delete-message/:id", deleteMessage);
messageRouter.delete("/delete/:id", deleteChat);

export default messageRouter;
