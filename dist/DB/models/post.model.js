"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.postModel = exports.reactionSchema = void 0;
const mongoose_1 = require("mongoose");
const post_types_1 = require("../../modules/post/post.types");
exports.reactionSchema = new mongoose_1.Schema({
    userId: {
        type: mongoose_1.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    type: {
        type: Number,
        enum: post_types_1.ReactionEnum,
        required: true
    }
}, { _id: false });
const postSchema = new mongoose_1.Schema({
    content: {
        type: String,
        trim: true,
        minLength: 1,
        maxLength: 5000,
        // a post must have text or at least one attachment
        required: function () {
            return !this.attachments?.length;
        }
    },
    attachments: {
        type: [String],
        default: []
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
        type: [exports.reactionSchema],
        default: []
    },
    availability: {
        type: Number,
        enum: post_types_1.PostAvailabilityEnum,
        default: post_types_1.PostAvailabilityEnum.public
    },
    allowComments: {
        type: Boolean,
        default: true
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
postSchema.virtual("comments", {
    ref: "Comment",
    localField: "_id",
    foreignField: "postId",
    justOne: false
});
postSchema.pre(["findOne", "find", "findOneAndUpdate", "updateOne", "updateMany", "countDocuments"], function () {
    const query = this.getQuery();
    if (query.deletedAt === undefined) {
        this.setQuery({ ...query, deletedAt: { $exists: false } });
    }
});
exports.postModel = (0, mongoose_1.model)("Post", postSchema);
