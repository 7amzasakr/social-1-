"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.reactPostSchema = exports.listPostsSchema = exports.postIdSchema = exports.updatePostSchema = exports.createPostSchema = exports.postFields = exports.MAX_POST_ATTACHMENTS = void 0;
const zod_1 = __importDefault(require("zod"));
const validation_utils_1 = require("../../utils/validation/validation.utils");
const post_types_1 = require("./post.types");
exports.MAX_POST_ATTACHMENTS = 5;
// multipart sends a single value as a string and repeated values as an array
const toArray = (value) => value === undefined || Array.isArray(value) ? value : [value];
exports.postFields = {
    content: zod_1.default.string().trim().min(1).max(5000),
    // multipart sends numbers as strings
    availability: zod_1.default.coerce.number().pipe(zod_1.default.enum(post_types_1.PostAvailabilityEnum)),
    allowComments: zod_1.default.union([zod_1.default.boolean(), zod_1.default.stringbool()]),
    tags: zod_1.default.preprocess(toArray, zod_1.default.array((0, validation_utils_1.isObjectId)()).max(20)),
    removeAttachments: zod_1.default.preprocess(toArray, zod_1.default.array(zod_1.default.string().min(1)).max(exports.MAX_POST_ATTACHMENTS)),
    reaction: zod_1.default.enum(post_types_1.ReactionEnum),
    id: (0, validation_utils_1.isObjectId)()
};
exports.createPostSchema = {
    body: zod_1.default.strictObject({
        content: exports.postFields.content.optional(),
        availability: exports.postFields.availability.optional(),
        allowComments: exports.postFields.allowComments.optional(),
        tags: exports.postFields.tags.optional()
    })
};
exports.updatePostSchema = {
    params: zod_1.default.strictObject({
        postId: exports.postFields.id
    }),
    body: zod_1.default.strictObject({
        content: exports.postFields.content.optional(),
        availability: exports.postFields.availability.optional(),
        allowComments: exports.postFields.allowComments.optional(),
        tags: exports.postFields.tags.optional(),
        removeAttachments: exports.postFields.removeAttachments.optional()
    })
};
exports.postIdSchema = {
    params: zod_1.default.strictObject({
        postId: exports.postFields.id
    })
};
exports.listPostsSchema = {
    query: zod_1.default.strictObject({
        page: zod_1.default.coerce.number().int().min(1).default(1),
        limit: zod_1.default.coerce.number().int().min(1).max(50).default(10),
        userId: exports.postFields.id.optional()
    })
};
exports.reactPostSchema = {
    params: zod_1.default.strictObject({
        postId: exports.postFields.id
    }),
    body: zod_1.default.strictObject({
        reaction: exports.postFields.reaction
    })
};
