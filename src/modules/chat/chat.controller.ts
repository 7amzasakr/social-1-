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
    getChat : "/:userId",                        //GET
    createGroup : "/create-group",               //POST
    getGroupChat : "/get-group-chat/:groupId"    //GET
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


router.post(routes.createGroup,auth,successRes(
    async (req,res)=>{
        const user = req.user as HUser
        const {data} = await chatServices.createGroup(user._id,req.body.name,req.body.participant)
        return {
            data
        }
    }
))


router.get(routes.getGroupChat,auth,successRes(
    async (req,res)=>{
        const user = req.user as HUser
        const {data} = await chatServices.getGroupChat(user._id,req.params.groupId as string)
        return {
            data
        }
    }
))









export default router