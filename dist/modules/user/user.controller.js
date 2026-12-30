"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.routes = void 0;
const express_1 = require("express");
const user_services_1 = require("./user.services");
const success_res_1 = require("../../utils/success.res");
const auth_middlewares_1 = require("../../middlewares/auth.middlewares");
const uploadFile_1 = require("../../utils/multer/uploadFile");
const error_class_1 = require("../../utils/errorHandiling/error.class");
const user_validation_1 = require("./user.validation");
const validation_middleware_1 = require("../../middlewares/validation.middleware");
const fileCheck_1 = require("../../utils/multer/fileCheck");
const router = (0, express_1.Router)();
exports.routes = {
    base: "/users",
    signup: "/signup", //POST
    login: "/login", //POST
    loginWithGoogle: "/login-with-gmail", //POST
    loginWithFacebook: "/login-with-facebook", //POST
    profile: "/me", //GET,
    confirmEmail: "/confirm-email", //POST
    resendOtp: "/resend-otp", //POST
    profileImage: "/profile-image", //PATCH
    presigned: "/presigned", //POST
    sendFriendRequest: "/friend-request", //POST
    listFriendRequest: "/friend-request", //GET
    friendRequestRes: "/friend-request", //PATCH
    deleteProfileImage: "/delete-profile-image", //DELETE
    forgetPassword: "/forget-password", //PATCH 
    resetPassword: "/reset-password", //PATCH
    updatePassword: "/update-password", //PATCH
    search: "/search", //GET
    listFriends: "/friends",
    logout: "/logout", // POST
};
router.post(exports.routes.signup, (0, success_res_1.successRes)(async (req, res) => {
    const { body } = req;
    const { data } = await user_services_1.userServices.signupServices(body);
    return {
        data
    };
}));
router.post(exports.routes.confirmEmail, (0, success_res_1.successRes)(async (req, res) => {
    const { email, otp } = req.body;
    const { data } = await user_services_1.userServices.confirmDataService({
        email,
        otp
    });
    return { data };
}));
router.post(exports.routes.login, (0, success_res_1.successRes)(async (req, res) => {
    const { identifier, password } = req.body;
    const { data } = await user_services_1.userServices.loginService({ identifier, password });
    return {
        data,
    };
}));
router.post(exports.routes.loginWithGoogle, (0, success_res_1.successRes)(async (req, res) => {
    const { token } = req.body;
    const { data } = await user_services_1.userServices.googleLoginService({ token });
    return {
        data
    };
}));
router.post(exports.routes.loginWithFacebook, (0, success_res_1.successRes)(async (req, res) => {
    const { token } = req.body;
    const { data } = await user_services_1.userServices.facebookLoginServices({ token });
    return {
        data
    };
}));
router.post(exports.routes.resendOtp, (0, success_res_1.successRes)(async (req, res) => {
    const { email } = req.body;
    const { data } = await user_services_1.userServices.resendOtpService({ email });
    return { data };
}));
router.patch(exports.routes.forgetPassword, (0, success_res_1.successRes)(async (req, res) => {
    const { email } = req.body;
    const { data } = await user_services_1.userServices.forgetPassSendOtp({ email });
    return {
        data
    };
}));
router.patch(exports.routes.resetPassword, (0, success_res_1.successRes)(async (req, res) => {
    const { email, otp, password } = req.body;
    const { data } = await user_services_1.userServices.resetPassword({ email, otp, password });
    return { data };
}));
router.patch(exports.routes.updatePassword, auth_middlewares_1.auth, (0, success_res_1.successRes)(async (req, res) => {
    const { oldPassword, newPassword } = req.body;
    const { data } = await user_services_1.userServices.updatePassword({ user: req.user, oldPassword, newPassword });
    return {
        data
    };
}));
router.get(exports.routes.search, auth_middlewares_1.auth, (0, success_res_1.successRes)(async (req, res) => {
    const { name, page, limit } = req.query;
    const data = await user_services_1.userServices.searchUsers({
        currentId: req.user._id.toString(),
        search: String(name ?? ""),
        page: Math.max(Number(page) || 1, 1),
        limit: Math.min(Math.max(Number(limit) || 10, 1), 50)
    });
    return {
        data
    };
}));
router.get(exports.routes.profile, auth_middlewares_1.auth, (0, success_res_1.successRes)(async (req, res) => {
    const { user } = req;
    const { data } = await user_services_1.userServices.getUserGroups(user?._id);
    return {
        data: { user: user,
            groups: data.groups }
    };
}));
router.patch(exports.routes.profileImage, auth_middlewares_1.auth, uploadFile_1.uploadImage.single("image"), (0, fileCheck_1.fileCheck)(), (0, success_res_1.successRes)(async (req) => {
    if (!req.file) {
        throw new error_class_1.BadRequestException("image is required");
    }
    if (!req.user) {
        throw new error_class_1.NotFoundException("user not found");
    }
    const data = await user_services_1.userServices.profileImage(req.file, req.user._id.toString());
    return { data };
}));
// router.post(routes.presigned,auth,successRes(
//     async (req , res)=>{
//         const {data} = await userServices.presignerCreate(req.body.filename,req.body.contentType,req.user?._id as Types.ObjectId)
//         return {
//             data
//         }
//     }
// ))
router.route(exports.routes.sendFriendRequest)
    .post(auth_middlewares_1.auth, (0, validation_middleware_1.validation)(user_validation_1.sendFriendRequestSchema), (0, success_res_1.successRes)(async (req, res) => {
    const { data } = await user_services_1.userServices.sendFriendRequest(req.user?._id, req.body.to);
    return {
        data
    };
}))
    .get(auth_middlewares_1.auth, (0, success_res_1.successRes)(async (req, res) => {
    const { data } = await user_services_1.userServices.listFriendRequest(req.user?._id);
    return {
        data
    };
}))
    .patch(auth_middlewares_1.auth, (0, success_res_1.successRes)(async (req, res) => {
    const userId = req.user?._id;
    const { friendReq, status } = req.body;
    const { data } = await user_services_1.userServices.friendRequestResponse(userId, friendReq, status);
    return {
        data
    };
}));
router.get(exports.routes.listFriends, auth_middlewares_1.auth, (0, success_res_1.successRes)(async (req, res) => {
    const { data } = await user_services_1.userServices.listFriends(req.user?._id);
    return { data };
}));
router.post("/upload", uploadFile_1.upload.single("file"), async (req, res) => {
    if (!req.file) {
        return res.status(400).json({
            message: "please upload a file"
        });
    }
    const result = await user_services_1.userServices.uploadFile(req.file);
    return res.status(200).json({
        message: "file upload successfully",
        data: result
    });
});
router.delete(exports.routes.deleteProfileImage, auth_middlewares_1.auth, (0, success_res_1.successRes)(async (req, res) => {
    const { data } = await user_services_1.userServices.deleteProfileImage(req.user._id);
    return {
        data
    };
}));
exports.default = router;
