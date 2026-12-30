import { Types } from "mongoose";
import { ChatRepo } from "../../DB/repo/chat.repo";
import { FriendRequestRepo } from "../../DB/repo/friendRequest.repo";
import { UserRepo } from "../../DB/repo/user.repo";
import { BadRequestException, NotFoundException } from "../../utils/errorHandiling/error.class";
import { HUser } from "../user/user.types";
import { nanoid } from "nanoid";
import { Socket } from "socket.io";
import { Type } from "@aws-sdk/client-s3";




class ChatServices {
    private chatRepo =  new ChatRepo()
    private friendRequestRepo = new FriendRequestRepo()
    private userRepo = new UserRepo()


    async getChat (loggedInUserId :Types.ObjectId,friendId:Types.ObjectId , user : HUser){
        const friend = await this.userRepo.findOne({_id : friendId})
        if(!friend){
            throw new NotFoundException("friend not found")
        }
        const isFriend = await this.friendRequestRepo.findOne({
            $or : [
                {from : loggedInUserId , to : friendId},
                {to : loggedInUserId, from :friendId}
            ]

        })

        if(!isFriend){
            throw new BadRequestException("not friends")
        }


        let chat = await this.chatRepo.findOne({
            participant : {
                $in : [loggedInUserId,friendId],
                $size: 2
            },
            isGroup : false
        },{
            populate : {
                path : "participant"
            }
        })

        if(chat){
            return {
                data : {
                    chat
                }
            }
        }

        chat = await this.chatRepo.create({
            participant : [
                loggedInUserId , friendId
            ],
            isGroup : false,
            messages : []
        })
        // chat.participant[0] = {
        //     profileImage : user.profileImage,
        //     _id : user._id 
        // } as any

        return {
            data  :{
                chat : null
            }
        }

    } 

    async createGroup(userId : Types.ObjectId,name : string , participant :Types.ObjectId[] = []){
        if(!name?.trim()){
            throw new BadRequestException("group name is required")
        }

        const uniqueParticipantIds = [
            ...new Map(
                (Array.isArray(participant) ? participant : [])
                    .filter(id => String(id) !== String(userId))
                    .map(id => [String(id), id])
            ).values()
        ]

        if(uniqueParticipantIds.length){
            const isParticipantExist = await this.userRepo.find({
                _id : {$in : uniqueParticipantIds}
            })
            if(uniqueParticipantIds.length != isParticipantExist.length){
                throw new BadRequestException("some ids not found")
            }
        }

        const group =  await this.chatRepo.create({
            group : name, 
            isGroup : true,
            participant : [...uniqueParticipantIds, userId],
            roomId : nanoid(5)
        })

        return {
            data : group 
        }
    }

    async getGroupChat(userId : Types.ObjectId, groupId : string){
        const group =  await this.chatRepo.findOne({
            isGroup : true,
            _id : groupId,
            participant : {
                $in : [userId]
            },
        },{
            populate :[
                {
                    path : "messages.createdBy"
                }
            ]
        })
        if(!group){
            throw new NotFoundException("group not found")
        }
        return {data : {chat : group}}
    }

} 



export default new ChatServices()