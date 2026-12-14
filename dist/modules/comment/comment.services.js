"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.commentServices = void 0;
const comment_repo_1 = require("../../DB/repo/comment.repo");
const r2_services_1 = require("../../cloudflare/r2.services");
const post_services_1 = require("../post/post.services");
const error_class_1 = require("../../utils/errorHandiling/error.class");
const reactions_utils_1 = require("../../utils/reactions/reactions.utils");
const AUTHOR_FIELDS = "firstName lastName userName profileImage";
class CommentService {
    commentRepo = new comment_repo_1.CommentRepo();
    populate = [
        { path: "createdBy", select: AUTHOR_FIELDS },
        { path: "tags", select: AUTHOR_FIELDS },
        { path: "repliesCount" }
    ];
    async uploadAttachment(user, file) {
        if (!file) {
            return undefined;
        }
        return await r2_services_1.r2Service.uploadFile({
            path: `${user._id}/comments`,
            file
        });
    }
    async findComment(post, commentId) {
        const comment = await this.commentRepo.findOne({ _id: commentId, postId: post._id });
        if (!comment) {
            throw new error_class_1.NotFoundException("comment not found");
        }
        return comment;
    }
    async list(filter, { page, limit }, sort) {
        const [comments, total] = await Promise.all([
            this.commentRepo.find(filter, {
                skip: (page - 1) * limit,
                limit,
                sort: { createdAt: sort },
                populate: this.populate
            }),
            this.commentRepo.countDocuments(filter)
        ]);
        return {
            comments,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit)
            }
        };
    }
    // shared by comment and reply
    async create(user, post, data, file, parentId) {
        if (!post.allowComments) {
            throw new error_class_1.ForbiddenException("comments are turned off for this post");
        }
        if (!data.content && !file) {
            throw new error_class_1.BadRequestException("comment must have content or attachment");
        }
        const tags = data.tags ? await post_services_1.postServices.validateTags(user, data.tags) : [];
        const attachment = await this.uploadAttachment(user, file);
        const commentData = {
            postId: post._id,
            createdBy: user._id,
            tags
        };
        if (parentId)
            commentData.commentId = parentId;
        if (data.content !== undefined)
            commentData.content = data.content;
        if (attachment)
            commentData.attachment = attachment;
        const comment = await this.commentRepo.create(commentData);
        return { data: { comment } };
    }
    // ---------------------------------- comments ----------------------------------
    async createComment(user, postId, data, file) {
        const post = await post_services_1.postServices.findVisiblePost(user, postId);
        return await this.create(user, post, data, file);
    }
    async replyComment(user, postId, commentId, data, file) {
        const post = await post_services_1.postServices.findVisiblePost(user, postId);
        const parent = await this.findComment(post, commentId);
        // replies are one level deep: replying to a reply attaches to its top-level comment
        return await this.create(user, post, data, file, parent.commentId ?? parent._id);
    }
    async listComments(user, postId, pagination) {
        const post = await post_services_1.postServices.findVisiblePost(user, postId);
        // top-level comments only, newest first
        const data = await this.list({ postId: post._id, commentId: { $exists: false } }, pagination, -1);
        return { data };
    }
    async listReplies(user, postId, commentId, pagination) {
        const post = await post_services_1.postServices.findVisiblePost(user, postId);
        const comment = await this.findComment(post, commentId);
        // replies read top to bottom, oldest first
        const data = await this.list({ postId: post._id, commentId: comment._id }, pagination, 1);
        return { data };
    }
    async getComment(user, postId, commentId) {
        const post = await post_services_1.postServices.findVisiblePost(user, postId);
        const comment = await this.commentRepo.findOne({ _id: commentId, postId: post._id }, { populate: this.populate });
        if (!comment) {
            throw new error_class_1.NotFoundException("comment not found");
        }
        return { data: { comment } };
    }
    async updateComment(user, postId, commentId, data, file) {
        if (!Object.keys(data).length && !file) {
            throw new error_class_1.BadRequestException("nothing to update");
        }
        const post = await post_services_1.postServices.findVisiblePost(user, postId);
        const comment = await this.findComment(post, commentId);
        if (!comment.createdBy.equals(user._id)) {
            throw new error_class_1.ForbiddenException("you can only edit your own comments");
        }
        const removeAttachment = data.removeAttachment && !file;
        if (!data.content && !comment.content && (removeAttachment || (!comment.attachment && !file))) {
            throw new error_class_1.BadRequestException("comment must have content or attachment");
        }
        if (data.content !== undefined)
            comment.content = data.content;
        if (data.tags)
            comment.tags = await post_services_1.postServices.validateTags(user, data.tags);
        if (file) {
            // a new file replaces the old attachment
            comment.attachment = await this.uploadAttachment(user, file);
        }
        else if (removeAttachment) {
            comment.set("attachment", undefined);
        }
        comment.updatedBy = user._id;
        await comment.save();
        return { data: { comment } };
    }
    // comment owner or post owner can delete, replies are deleted with it
    async deleteComment(user, postId, commentId) {
        const post = await post_services_1.postServices.findVisiblePost(user, postId);
        const comment = await this.findComment(post, commentId);
        if (!comment.createdBy.equals(user._id) && !post.createdBy.equals(user._id)) {
            throw new error_class_1.ForbiddenException("you can not delete this comment");
        }
        const deletedAt = new Date();
        comment.deletedAt = deletedAt;
        comment.deletedBy = user._id;
        await comment.save();
        await this.commentRepo.updateMany({ commentId: comment._id }, { $set: { deletedAt, deletedBy: user._id } });
        return { data: {} };
    }
    // same reaction again removes it, a different one replaces it (one atomic update)
    async react(user, postId, commentId, { reaction }) {
        const post = await post_services_1.postServices.findVisiblePost(user, postId);
        const comment = await this.commentRepo.findOneAndUpdate({ _id: commentId, postId: post._id }, (0, reactions_utils_1.toggleReactionPipeline)(user._id, reaction), { returnDocument: "after", updatePipeline: true });
        if (!comment) {
            throw new error_class_1.NotFoundException("comment not found");
        }
        const mine = comment.reactions.find((r) => r.userId.equals(user._id));
        return {
            data: {
                reaction: mine?.type ?? null,
                reactionsCount: comment.reactions.length,
                summary: (0, reactions_utils_1.reactionsSummary)(comment.reactions)
            }
        };
    }
}
exports.commentServices = new CommentService();
