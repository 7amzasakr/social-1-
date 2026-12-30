import { Socket } from "socket.io";
import { userModel } from "../../DB/models/user.model";
import { BadRequestException, NotFoundException } from "../../utils/errorHandiling/error.class";
import { chatModel } from "../../DB/models/chat.model";
import { redisClient } from "../../DB/redis.connection";
import { UserRepo } from "../../DB/repo/user.repo";
import { FriendRequestRepo } from "../../DB/repo/friendRequest.repo";
import { FriendRequestEnum, HUser } from "../user/user.types";
import { Types } from "mongoose";
import { ChatRepo } from "../../DB/repo/chat.repo";
import { userSocketsKey } from "../../utils/redis.services";










class ChatSocketServices{

    private userRepo = new UserRepo()
    private friendRequestRepo = new FriendRequestRepo()
    private chatRepo = new ChatRepo()

    async sendMessage(socket :Socket , data : {content : string,sendTo : string}){
        try {
            const userId = socket.user?._id as Types.ObjectId
            const friend = await this.userRepo.findOne({_id : data.sendTo})
            if(!friend){
                throw new NotFoundException("friend not found")
            }
            const isFriend = await this.friendRequestRepo.findOne({
                $or : [
                    {from : userId , to : data.sendTo},
                    {to : userId , from :data.sendTo}
                ],

                status : FriendRequestEnum.accepted
            })

            if(!isFriend){
                throw new BadRequestException("not friends")
            }


            const chat = await this.chatRepo.findOne({
                participant : {
                    $in : [userId,data.sendTo],
                    $size: 2
                },
                isGroup : false
            // },{
            //     populate : {
            //         path : "participant"
            //     }
            })

            if(!chat){
                throw new BadRequestException("chat not exist")
            }

            chat.messages.push({
                content : data.content,
                createdBy : userId
            })

            await chat.save()

            const userSockets = JSON.parse(await redisClient.get(userSocketsKey(data.sendTo))|| "[]")
            socket.to(userSockets).emit("newMessage",{content :data.content ,from :{_id : userId, profileImage : socket.user?.profileImage}})
            socket.emit("successMessage", data.content)
        }catch(error){
            console.log(error);
            
            socket.emit("custom_error",(error as Error).message)
        }
    }

    async joinGroup(socket : Socket,data : {roomId : string}){
        try {
            const userId = socket.user?._id as Types.ObjectId
            const group = await this.chatRepo.findOne({
                isGroup : true,
                roomId : data.roomId,
                participant : {
                    $in : [userId]
                }
            })
            if(!group){
                throw new NotFoundException("group not found")
            }
            socket.join(data.roomId)
             
        } catch (error) {
           console.log(error);
           socket.emit("custom_error",(error as Error).message)
        }
    }

    async sendGroupMessage(socket : Socket , data : {content : string,groupId : string|Types.ObjectId}){
       try{
            const user = socket.user as HUser
            const userId = user._id
            const group = await this.chatRepo.findOne({
                isGroup : true,
                _id : data.groupId,
                participant : {
                    $in : [userId]
                }
            })
            if(!group){
                throw new NotFoundException("group not found")
            }

            group.messages.push({
                content : data.content,
                createdBy : userId
            })

            await group.save()
            socket.to(group.roomId).emit("newMessage",{content : data.content,from :{_id :userId,profileImage : user.profileImage},groupId :group._id})
            socket.emit("successMessage",data.content)
        }catch (error) {
           console.log(error);
           socket.emit("custom_error",(error as Error).message)
        }
    }
}

export const chatSocketServices = new ChatSocketServices()