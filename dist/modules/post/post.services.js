"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.postServices = void 0;
const mongoose_1 = require("mongoose");
const comment_repo_1 = require("../../DB/repo/comment.repo");
const post_repo_1 = require("../../DB/repo/post.repo");
const user_repo_1 = require("../../DB/repo/user.repo");
const user_types_1 = require("../user/user.types");
const post_types_1 = require("./post.types");
const post_validation_1 = require("./post.validation");
const friendRequest_repo_1 = require("../../DB/repo/friendRequest.repo");
const error_class_1 = require("../../utils/errorHandiling/error.class");
const reactions_utils_1 = require("../../utils/reactions/reactions.utils");
const r2_services_1 = require("../../cloudflare/r2.services");
const AUTHOR_FIELDS = "firstName lastName userName profileImage";
class PostService {
    postRepo = new post_repo_1.PostRepo();
    userRepo = new user_repo_1.UserRepo();
    commentRepo = new comment_repo_1.CommentRepo();
    friendRequestRepo = new friendRequest_repo_1.FriendRequestRepo();
    populate = [
        { path: "createdBy", select: AUTHOR_FIELDS },
        { path: "tags", select: AUTHOR_FIELDS }
    ];
    // ---------------------------------- helpers ----------------------------------
    async getFriendIds(userId) {
        const requests = await this.friendRequestRepo.find({
            $or: [
                { from: userId },
                { to: userId }
            ],
            status: user_types_1.FriendRequestEnum.accepted
        });
        return requests.map((req) => req.from.equals(userId) ? req.to : req.from);
    }
    // posts the user is allowed to see
    async visibilityFilter(user) {
        const friendIds = await this.getFriendIds(user._id);
        return {
            $or: [
                { availability: post_types_1.PostAvailabilityEnum.public },
                { createdBy: user._id },
                { availability: post_types_1.PostAvailabilityEnum.friends, createdBy: { $in: friendIds } },
                { availability: { $ne: post_types_1.PostAvailabilityEnum.onlyMe }, tags: user._id }
            ]
        };
    }
    async validateTags(user, tags) {
        const ids = [...new Set(tags)].filter((id) => !user._id.equals(id));
        if (ids.length) {
            const users = await this.userRepo.find({ _id: { $in: ids } });
            if (users.length != ids.length) {
                throw new error_class_1.NotFoundException("some tagged users not found");
            }
        }
        return ids.map((id) => new mongoose_1.Types.ObjectId(id));
    }
    async uploadAttachments(user, files) {
        if (!files.length) {
            return [];
        }
        return await r2_services_1.r2Service.uploadFiles({
            path: `${user._id}/posts`,
            files
        });
    }
    // post must exist, not be deleted and be visible to this user
    async findVisiblePost(user, postId) {
        const post = await this.postRepo.findOne({ _id: postId, ...await this.visibilityFilter(user) });
        if (!post) {
            throw new error_class_1.NotFoundException("post not found");
        }
        return post;
    }
    async findOwnPost(user, postId) {
        const post = await this.postRepo.findOne({ _id: postId, createdBy: user._id });
        if (!post) {
            throw new error_class_1.NotFoundException("post not found");
        }
        return post;
    }
    // ---------------------------------- posts ----------------------------------
    async createPost(user, data, files = []) {
        if (!data.content && !files.length) {
            throw new error_class_1.BadRequestException("post must have content or attachments");
        }
        const tags = data.tags ? await this.validateTags(user, data.tags) : [];
        const attachments = await this.uploadAttachments(user, files);
        const postData = {
            createdBy: user._id,
            attachments,
            tags
        };
        if (data.content !== undefined)
            postData.content = data.content;
        if (data.availability !== undefined)
            postData.availability = data.availability;
        if (data.allowComments !== undefined)
            postData.allowComments = data.allowComments;
        const post = await this.postRepo.create(postData);
        return { data: { post } };
    }
    async listPosts(user, { page, limit, userId }) {
        const filter = await this.visibilityFilter(user);
        if (userId) {
            filter.createdBy = new mongoose_1.Types.ObjectId(userId);
        }
        const [posts, total] = await Promise.all([
            this.postRepo.find(filter, {
                skip: (page - 1) * limit,
                limit,
                sort: { createdAt: -1 },
                populate: this.populate
            }),
            this.postRepo.countDocuments(filter)
        ]);
        return {
            data: {
                posts,
                pagination: {
                    page,
                    limit,
                    total,
                    pages: Math.ceil(total / limit)
                }
            }
        };
    }
    async getPost(user, postId) {
        const post = await this.postRepo.findOne({ _id: postId, ...await this.visibilityFilter(user) }, { populate: this.populate });
        if (!post) {
            throw new error_class_1.NotFoundException("post not found");
        }
        return { data: { post } };
    }
    async updatePost(user, postId, data, files = []) {
        if (!Object.keys(data).length && !files.length) {
            throw new error_class_1.BadRequestException("nothing to update");
        }
        const post = await this.findOwnPost(user, postId);
        if (data.removeAttachments) {
            const missing = data.removeAttachments.filter((key) => !post.attachments.includes(key));
            if (missing.length) {
                throw new error_class_1.BadRequestException("some attachments not found on this post", { missing });
            }
            const toRemove = new Set(data.removeAttachments);
            post.attachments = post.attachments.filter((key) => !toRemove.has(key));
        }
        if (post.attachments.length + files.length > post_validation_1.MAX_POST_ATTACHMENTS) {
            throw new error_class_1.BadRequestException(`a post can have at most ${post_validation_1.MAX_POST_ATTACHMENTS} attachments`);
        }
        if (!data.content && !post.content && !post.attachments.length && !files.length) {
            throw new error_class_1.BadRequestException("post must have content or attachments");
        }
        if (data.content !== undefined)
            post.content = data.content;
        if (data.availability !== undefined)
            post.availability = data.availability;
        if (data.allowComments !== undefined)
            post.allowComments = data.allowComments;
        if (data.tags)
            post.tags = await this.validateTags(user, data.tags);
        post.attachments.push(...await this.uploadAttachments(user, files));
        post.updatedBy = user._id;
        await post.save();
        return { data: { post } };
    }
    async deletePost(user, postId) {
        const post = await this.findOwnPost(user, postId);
        const deletedAt = new Date();
        post.deletedAt = deletedAt;
        post.deletedBy = user._id;
        await post.save();
        await this.commentRepo.updateMany({ postId: post._id }, { $set: { deletedAt, deletedBy: user._id } });
        return { data: {} };
    }
    // same reaction again removes it, a different one replaces it
    async react(user, postId, { reaction }) {
        const post = await this.postRepo.findOne({ _id: postId, ...await this.visibilityFilter(user) });
        if (!post) {
            throw new error_class_1.NotFoundException("post not found");
        }
        const current = post.reactions.find((r) => r.userId.equals(user._id));
        let updated;
        if (current?.type === reaction) {
            updated = await this.postRepo.findOneAndUpdate({ _id: post._id }, { $pull: { reactions: { userId: user._id } } });
        }
        else if (current) {
            updated = await this.postRepo.findOneAndUpdate({ _id: post._id, "reactions.userId": user._id }, { $set: { "reactions.$.type": reaction } });
        }
        else {
            updated = await this.postRepo.findOneAndUpdate({ _id: post._id, "reactions.userId": { $ne: user._id } }, { $push: { reactions: { userId: user._id, type: reaction } } });
        }
        const reactions = updated?.reactions ?? [];
        return {
            data: {
                reaction: current?.type === reaction ? null : reaction,
                reactionsCount: reactions.length,
                summary: this.reactionsSummary(reactions)
            }
        };
    }
    async reactWithPipeline(user, postId, { reaction }) {
        const post = await this.postRepo.findOneAndUpdate(
        // the post must exist, not be deleted (model hook) and be visible to this user
        { _id: postId, ...await this.visibilityFilter(user) }, 
        // add / remove / replace the reaction, see utils/reactions
        (0, reactions_utils_1.toggleReactionPipeline)(user._id, reaction), { returnDocument: "after", updatePipeline: true });
        if (!post) {
            throw new error_class_1.NotFoundException("post not found");
        }
        // the returned document is the state after the update, so read my reaction from it
        const mine = post.reactions.find((r) => r.userId.equals(user._id));
        return {
            data: {
                reaction: mine?.type ?? null,
                reactionsCount: post.reactions.length,
                summary: this.reactionsSummary(post.reactions)
            }
        };
    }
    // count per reaction name, e.g. { like: 3, love: 1 }
    reactionsSummary(reactions) {
        const summary = {};
        for (const { type } of reactions) {
            const name = post_types_1.ReactionEnum[type];
            summary[name] = (summary[name] ?? 0) + 1;
        }
        return summary;
    }
}
exports.postServices = new PostService();
