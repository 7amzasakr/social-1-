"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.routes = void 0;
const express_1 = require("express");
const validation_middleware_1 = require("../../middlewares/validation.middleware");
const uploadFile_1 = require("../../utils/multer/uploadFile");
const success_res_1 = require("../../utils/success.res");
const comment_controller_1 = __importStar(require("../comment/comment.controller"));
const post_services_1 = require("./post.services");
const post_validation_1 = require("./post.validation");
const auth_middlewares_1 = require("../../middlewares/auth.middlewares");
const router = (0, express_1.Router)();
exports.routes = {
    base: "/posts",
    posts: "/", // POST | GET
    post: "/:postId", // GET | PATCH | DELETE
    react: "/:postId/react", // PATCH
};
const uploadAttachments = (0, uploadFile_1.uploadFile)({ storageType: uploadFile_1.StorageTypeEnum.MEMORY }).array("attachments", post_validation_1.MAX_POST_ATTACHMENTS);
router.route(exports.routes.posts)
    .post(auth_middlewares_1.auth, uploadAttachments, (0, validation_middleware_1.validation)(post_validation_1.createPostSchema), (0, success_res_1.successRes)(async (req, res) => {
    const { data } = await post_services_1.postServices.createPost(req.user, req.body, req.files);
    return {
        data,
        status: 201,
        msg: "post created"
    };
}))
    .get(auth_middlewares_1.auth, (0, validation_middleware_1.validation)(post_validation_1.listPostsSchema), (0, success_res_1.successRes)(async (req, res) => {
    // req.query is read-only in express 5, so parse again to get defaults and coerced values
    const query = post_validation_1.listPostsSchema.query.parse(req.query);
    const { data } = await post_services_1.postServices.listPosts(req.user, query);
    return {
        data
    };
}));
router.route(exports.routes.post)
    .get(auth_middlewares_1.auth, (0, validation_middleware_1.validation)(post_validation_1.postIdSchema), (0, success_res_1.successRes)(async (req, res) => {
    const { data } = await post_services_1.postServices.getPost(req.user, req.params.postId);
    return {
        data
    };
}))
    .patch(auth_middlewares_1.auth, uploadAttachments, (0, validation_middleware_1.validation)(post_validation_1.updatePostSchema), (0, success_res_1.successRes)(async (req, res) => {
    const { data } = await post_services_1.postServices.updatePost(req.user, req.params.postId, req.body, req.files);
    return {
        data,
        msg: "post updated"
    };
}))
    .delete(auth_middlewares_1.auth, (0, validation_middleware_1.validation)(post_validation_1.postIdSchema), (0, success_res_1.successRes)(async (req, res) => {
    const { data } = await post_services_1.postServices.deletePost(req.user, req.params.postId);
    return {
        data,
        msg: "post deleted"
    };
}));
router.patch(exports.routes.react, auth_middlewares_1.auth, (0, validation_middleware_1.validation)(post_validation_1.reactPostSchema), (0, success_res_1.successRes)(async (req, res) => {
    // switch between the two implementations (same request / response):
    //  - react()             : read the post, decide in JS, then update (simple to read)
    //  - reactWithPipeline() : one atomic update with an aggregation pipeline (safe for concurrent requests)
    const { data } = await post_services_1.postServices.react(req.user, req.params.postId, req.body);
    // const { data } = await postServices.reactWithPipeline(req.user as HUser, req.params.postId as string, req.body)
    return {
        data
    };
}));
// /posts/:postId/comments
router.use(comment_controller_1.routes.base, comment_controller_1.default);
exports.default = router;
