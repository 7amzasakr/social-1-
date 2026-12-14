"use strict";
// import { model, Schema, Types } from "mongoose";
// import { FriendRequestEnum, IFriendRequest } from "../../modules/user/user.types";
// import { BadRequestException } from "../../utils/security/error.handel";
Object.defineProperty(exports, "__esModule", { value: true });
exports.friendRequestModel = void 0;
// const schema = new Schema<IFriendRequest>({
//     to : {
//         type : Types.ObjectId,
//         ref : "User",
//         required :true
//     },
//     from : {
//         type : Types.ObjectId,
//         ref : "User",
//         required :true
//     },
//     status : {
//         type : Number,
//         required : true,
//         default : FriendRequestEnum.pending
//     }
// },{
//     timestamps : true
// }
// )
// schema.pre("save", async function (){
//     if(this.isNew){
//         const request = await friendRequestModel.find({
//             $or:[
//                 {to :this.to , from : this.from},
//                 {from :this.to , to : this.from}
//             ],
//             status :{$in: [FriendRequestEnum.accepted , FriendRequestEnum.pending]}
//         })
//         if(request.length){
//             throw new BadRequestException("friend request already exist")
//         }
//     }
// })
// export const friendRequestModel = model<IFriendRequest>("friendRequest",schema)
const mongoose_1 = require("mongoose");
const user_types_1 = require("../../modules/user/user.types");
const error_class_1 = require("../../utils/errorHandiling/error.class");
const schema = new mongoose_1.Schema({
    to: {
        type: mongoose_1.Types.ObjectId,
        ref: "User",
        required: true
    },
    from: {
        type: mongoose_1.Types.ObjectId,
        ref: "User",
        required: true
    },
    status: {
        type: Number,
        required: true,
        default: user_types_1.FriendRequestEnum.pending
    }
}, {
    timestamps: true
});
schema.pre("save", async function () {
    if (this.isNew) {
        const request = await exports.friendRequestModel.find({
            $or: [
                { to: this.to, from: this.from },
                { to: this.from, from: this.to },
            ],
            status: { $in: [user_types_1.FriendRequestEnum.accepted, user_types_1.FriendRequestEnum.pending] }
        });
        if (request.length) {
            throw new error_class_1.BadRequestException("friend request already exist");
        }
    }
});
exports.friendRequestModel = (0, mongoose_1.model)("FriendRequest", schema);
