"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PostRepo = void 0;
const post_model_1 = require("../models/post.model");
const base_repo_1 = require("./base.repo");
class PostRepo extends base_repo_1.BaseRepo {
    constructor() {
        super(post_model_1.postModel);
    }
    async countDocuments(filter) {
        return await this.model.countDocuments(filter);
    }
}
exports.PostRepo = PostRepo;
