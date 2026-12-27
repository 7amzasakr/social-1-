import { Router } from "express";
import { auth } from "../../middlewares/auth.middlewares";
import { successRes } from "../../utils/success.res";
import { HUser } from "../user/user.types";
import { unknown } from "zod";
import { Types } from "mongoose";
import chatServices from "./chat.services";

const router = Router()



export const routes = {
    base : "/chats",
    getChat : "/:userId",           //GET

}


router.get(routes.getChat,auth,successRes(
    async (req,res)=>{
        const friendId = req.params.userId
        const user = req.user as HUser
        const {data} = await chatServices.getChat(user._id, friendId  as unknown as Types.ObjectId ,user)
        return {
            data
        }
    }
))









export default router