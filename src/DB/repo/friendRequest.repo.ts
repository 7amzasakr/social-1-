import type { IFriendRequest } from "../../modules/user/user.types";
import { friendRequestModel } from "../models/friendrequest.model";
import { BaseRepo } from "./base.repo";





// export class FriendRequestRepo extends BaseRepo<IFriendRequest>{
//     constructor(){
//         super(friendRequestModel)
//     }
// }

export class FriendRequestRepo extends BaseRepo<IFriendRequest, {}> {
    constructor() {
        super(friendRequestModel);
    }
}