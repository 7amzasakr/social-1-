import { Types } from "mongoose";


export interface IMessage {
    content : string
    createdBy : Types.ObjectId
    createdAt ?: Date
    updatedAt ?: Date
}

export interface IChat {
    participant : Types.ObjectId[],
    messages : IMessage[]
    createdAt : Date
    updatedAt : Date
    isGroup : boolean
    group : string
    roomId : string 
}