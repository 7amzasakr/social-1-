import { Types } from "mongoose";
import { ChatRepo } from "../../DB/repo/chat.repo";
import { FriendRequestRepo } from "../../DB/repo/friendRequest.repo";
import { UserRepo } from "../../DB/repo/user.repo";
import { BadRequestException, NotFoundException } from "../../utils/errorHandiling/error.class";
import { HUser } from "../user/user.types";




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


} 



export default new ChatServices()