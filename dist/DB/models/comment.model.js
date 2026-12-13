"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.commentModel = void 0;
const mongoose_1 = require("mongoose");
const post_model_1 = require("./post.model");
const commentSchema = new mongoose_1.Schema({
    content: {
        type: String,
        trim: true,
        minLength: 1,
        maxLength: 2000,
        // a comment must have text or an attachment
        required: function () {
            return !this.attachment;
        }
    },
    attachment: String,
    postId: {
        type: mongoose_1.Schema.Types.ObjectId,
        ref: "Post",
        required: true
    },
    commentId: {
        type: mongoose_1.Schema.Types.ObjectId,
        ref: "Comment"
    },
    createdBy: {
        type: mongoose_1.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    tags: [{
            type: mongoose_1.Schema.Types.ObjectId,
            ref: "User"
        }],
    reactions: {
        type: [post_model_1.reactionSchema],
        default: []
    },
    updatedBy: {
        type: mongoose_1.Schema.Types.ObjectId,
        ref: "User"
    },
    deletedAt: Date,
    deletedBy: {
        type: mongoose_1.Schema.Types.ObjectId,
        ref: "User"
    }
}, {
    timestamps: true,
    strict: true,
    strictQuery: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});
commentSchema.index({ postId: 1, commentId: 1, createdAt: -1 });
commentSchema.virtual("replies", {
    ref: "Comment",
    localField: "_id",
    foreignField: "commentId",
});
commentSchema.virtual("repliesCount", {
    ref: "Comment",
    localField: "_id",
    foreignField: "commentId",
    count: true
});
// hide soft-deleted comments unless the query asks for them explicitly
commentSchema.pre(["findOne", "find", "findOneAndUpdate", "updateOne", "updateMany", "countDocuments"], function () {
    const query = this.getQuery();
    if (query.deletedAt === undefined) {
        this.setQuery({ ...query, deletedAt: { $exists: false } });
    }
});
exports.commentModel = (0, mongoose_1.model)("Comment", commentSchema);
