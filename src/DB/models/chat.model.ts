import { model, Schema, Types } from "mongoose";
import { IChat, IMessage } from "../../modules/chat/chat.types";
import { string } from "zod";

const messageSchema = new Schema<IMessage>({
    createdBy :{
        type : Types.ObjectId,
        required : true,
        ref : "User"
    },
    content :{
        type : String,
        required :true
    }
})


const schema = new Schema<IChat>({
    messages:{type : [messageSchema]},
    participant : {
            type : [Types.ObjectId],
            ref : "User",
            required : true
        },
    isGroup : {
        type  :Boolean,
        default : false
    },
    roomId : {
        type : String,
        required : function(this){
            return this.isGroup ?? false
        }
    },
    group : {
        type : String,
        required : function(this){
            return this.isGroup ?? false
        }
    }
    
},{
    timestamps : true
})

export const chatModel = model<IChat>("chat",schema)