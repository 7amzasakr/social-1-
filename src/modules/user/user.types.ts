import type { HydratedDocument, Types,  } from "mongoose"

export enum GenderEnum {
    male,
    female
}
export enum ProviderEnum {
    system ,
    google ,
    facebook
}
export enum RoleEnum {
    user,
    admin
}

export interface IUser {

    firstName : string
    lastName : string
    email : string 
    password ?: string 
    phone ?: string | undefined
    age ?: number | undefined
    gender : GenderEnum
    provider : ProviderEnum
    role : RoleEnum
    bio ?: string | undefined
    userName ?: string 
    confirmedAt : Date
    blockedAt : Date
    profileImage?: { key?: string; url?: string }
    fullname : string
    deletedAt : Date
}

export type HUser = HydratedDocument<IUser>

export enum FriendRequestEnum {
    pending,
    accepted,
    rejected
}
export interface IFriendRequest {
    to : Types.ObjectId
    from : Types.ObjectId
    status : FriendRequestEnum
}

export type HFriendRequest = HydratedDocument<IFriendRequest>