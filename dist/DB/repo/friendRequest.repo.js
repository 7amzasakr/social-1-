"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FriendRequestRepo = void 0;
const friendrequest_model_1 = require("../models/friendrequest.model");
const base_repo_1 = require("./base.repo");
class FriendRequestRepo extends base_repo_1.BaseRepo {
    constructor() {
        super(friendrequest_model_1.friendRequestModel);
    }
}
exports.FriendRequestRepo = FriendRequestRepo;
