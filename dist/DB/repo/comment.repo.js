"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CommentRepo = void 0;
const comment_model_1 = require("../models/comment.model");
const base_repo_1 = require("./base.repo");
class CommentRepo extends base_repo_1.BaseRepo {
    constructor() {
        super(comment_model_1.commentModel);
    }
}
exports.CommentRepo = CommentRepo;
