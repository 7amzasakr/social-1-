"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.reactCommentSchema = exports.updateCommentSchema = exports.commentIdSchema = exports.listRepliesSchema = exports.listCommentsSchema = exports.replyCommentSchema = exports.createCommentSchema = exports.commentFields = void 0;
const zod_1 = __importDefault(require("zod"));
const validation_utils_1 = require("../../utils/validation/validation.utils");
const post_types_1 = require("../post/post.types");
// multipart sends a single value as a string and repeated values as an array
const toArray = (value) => value === undefined || Array.isArray(value) ? value : [value];
exports.commentFields = {
    content: zod_1.default.string().trim().min(1).max(2000),
    tags: zod_1.default.preprocess(toArray, zod_1.default.array((0, validation_utils_1.isObjectId)()).max(20)),
    removeAttachment: zod_1.default.union([zod_1.default.boolean(), zod_1.default.stringbool()]),
    reaction: zod_1.default.enum(post_types_1.ReactionEnum),
    page: zod_1.default.coerce.number().int().min(1).default(1),
    limit: zod_1.default.coerce.number().int().min(1).max(50).default(10),
    id: (0, validation_utils_1.isObjectId)()
};
const postParams = zod_1.default.strictObject({
    postId: exports.commentFields.id
});
const commentParams = zod_1.default.strictObject({
    postId: exports.commentFields.id,
    commentId: exports.commentFields.id
});
const paginationQuery = zod_1.default.strictObject({
    page: exports.commentFields.page,
    limit: exports.commentFields.limit
});
exports.createCommentSchema = {
    params: postParams,
    body: zod_1.default.strictObject({
        content: exports.commentFields.content.optional(),
        tags: exports.commentFields.tags.optional()
    })
};
exports.replyCommentSchema = {
    params: commentParams,
    body: exports.createCommentSchema.body
};
exports.listCommentsSchema = {
    params: postParams,
    query: paginationQuery
};
exports.listRepliesSchema = {
    params: commentParams,
    query: paginationQuery
};
exports.commentIdSchema = {
    params: commentParams
};
exports.updateCommentSchema = {
    params: commentParams,
    body: zod_1.default.strictObject({
        content: exports.commentFields.content.optional(),
        tags: exports.commentFields.tags.optional(),
        removeAttachment: exports.commentFields.removeAttachment.optional()
    })
};
exports.reactCommentSchema = {
    params: commentParams,
    body: zod_1.default.strictObject({
        reaction: exports.commentFields.reaction
    })
};
