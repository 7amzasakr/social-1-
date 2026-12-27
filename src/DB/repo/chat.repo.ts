import { IChat } from "../../modules/chat/chat.types";
import type { IUser } from "../../modules/user/user.types";
import { chatModel } from "../models/chat.model";
import { userModel } from "../models/user.model";
import { BaseRepo } from "./base.repo";

export class ChatRepo extends BaseRepo<IChat> {
    constructor() {
        super(chatModel)
    }
    
}