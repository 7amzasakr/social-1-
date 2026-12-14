"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.routes = void 0;
const express_1 = require("express");
const validation_middleware_1 = require("../../middlewares/validation.middleware");
const uploadFile_1 = require("../../utils/multer/uploadFile");
const success_res_1 = require("../../utils/success.res");
const comment_services_1 = require("./comment.services");
const comment_validation_1 = require("./comment.validation");
const auth_middlewares_1 = require("../../middlewares/auth.middlewares");
// mounted under /posts/:postId, mergeParams gives access to postId
const router = (0, express_1.Router)({ mergeParams: true });
exports.routes = {
    base: "/:postId/comments", // relative to /posts
    comments: "/", // POST | GET
    comment: "/:commentId", // GET | PATCH | DELETE
    replies: "/:commentId/replies", // POST | GET
    react: "/:commentId/react", // PATCH
};
const uploadAttachment = (0, uploadFile_1.uploadFile)({ storageType: uploadFile_1.StorageTypeEnum.MEMORY }).single("attachment");
router.route(exports.routes.comments)
    .post(auth_middlewares_1.auth, uploadAttachment, (0, validation_middleware_1.validation)(comment_validation_1.createCommentSchema), (0, success_res_1.successRes)(async (req, res) => {
    const { data } = await comment_services_1.commentServices.createComment(req.user, req.params.postId, req.body, req.file);
    return {
        data,
        status: 201,
        msg: "comment created"
    };
}))
    .get(auth_middlewares_1.auth, (0, validation_middleware_1.validation)(comment_validation_1.listCommentsSchema), (0, success_res_1.successRes)(async (req, res) => {
    // req.query is read-only in express 5, so parse again to get defaults and coerced values
    const query = comment_validation_1.listCommentsSchema.query.parse(req.query);
    const { data } = await comment_services_1.commentServices.listComments(req.user, req.params.postId, query);
    return {
        data
    };
}));
router.route(exports.routes.comment)
    .get(auth_middlewares_1.auth, (0, validation_middleware_1.validation)(comment_validation_1.commentIdSchema), (0, success_res_1.successRes)(async (req, res) => {
    const { data } = await comment_services_1.commentServices.getComment(req.user, req.params.postId, req.params.commentId);
    return {
        data
    };
}))
    .patch(auth_middlewares_1.auth, uploadAttachment, (0, validation_middleware_1.validation)(comment_validation_1.updateCommentSchema), (0, success_res_1.successRes)(async (req, res) => {
    const { data } = await comment_services_1.commentServices.updateComment(req.user, req.params.postId, req.params.commentId, req.body, req.file);
    return {
        data,
        msg: "comment updated"
    };
}))
    .delete(auth_middlewares_1.auth, (0, validation_middleware_1.validation)(comment_validation_1.commentIdSchema), (0, success_res_1.successRes)(async (req, res) => {
    const { data } = await comment_services_1.commentServices.deleteComment(req.user, req.params.postId, req.params.commentId);
    return {
        data,
        msg: "comment deleted"
    };
}));
router.route(exports.routes.replies)
    .post(auth_middlewares_1.auth, uploadAttachment, (0, validation_middleware_1.validation)(comment_validation_1.replyCommentSchema), (0, success_res_1.successRes)(async (req, res) => {
    const { data } = await comment_services_1.commentServices.replyComment(req.user, req.params.postId, req.params.commentId, req.body, req.file);
    return {
        data,
        status: 201,
        msg: "reply created"
    };
}))
    .get(auth_middlewares_1.auth, (0, validation_middleware_1.validation)(comment_validation_1.listRepliesSchema), (0, success_res_1.successRes)(async (req, res) => {
    const query = comment_validation_1.listRepliesSchema.query.parse(req.query);
    const { data } = await comment_services_1.commentServices.listReplies(req.user, req.params.postId, req.params.commentId, query);
    return {
        data
    };
}));
router.patch(exports.routes.react, auth_middlewares_1.auth, (0, validation_middleware_1.validation)(comment_validation_1.reactCommentSchema), (0, success_res_1.successRes)(async (req, res) => {
    const { data } = await comment_services_1.commentServices.react(req.user, req.params.postId, req.params.commentId, req.body);
    return {
        data
    };
}));
exports.default = router;
