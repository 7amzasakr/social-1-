"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.userSocketsKey = exports.loginBlockKey = exports.loginAttemptsKey = exports.userSessionJwtIdKey = exports.userSessionJwtIdPrefixKey = exports.attemptsBlockCountKey = exports.attemptsBlockKey = exports.attemptsKey = exports.forgetPasswordKey = exports.resendOtpKey = exports.confirmEmailKey = exports.userPrefixKey = void 0;
const userPrefixKey = (userId) => `socialApp:users:${userId}:otp`;
exports.userPrefixKey = userPrefixKey;
const confirmEmailKey = (userId) => `${(0, exports.userPrefixKey)(userId)}:confirmEmail`;
exports.confirmEmailKey = confirmEmailKey;
const resendOtpKey = (userId) => `${(0, exports.userPrefixKey)(userId)}:resend`;
exports.resendOtpKey = resendOtpKey;
const forgetPasswordKey = (userId) => `${(0, exports.userPrefixKey)(userId)}:forgetPassword`;
exports.forgetPasswordKey = forgetPasswordKey;
const attemptsKey = (userId) => `${(0, exports.userPrefixKey)(userId)}:attempts`;
exports.attemptsKey = attemptsKey;
const attemptsBlockKey = (userId) => `${(0, exports.userPrefixKey)(userId)}:block`;
exports.attemptsBlockKey = attemptsBlockKey;
const attemptsBlockCountKey = (userId) => `${(0, exports.userPrefixKey)(userId)}:blockCount`;
exports.attemptsBlockCountKey = attemptsBlockCountKey;
const userSessionJwtIdPrefixKey = (userId) => {
    return `users:${userId}:session`;
};
exports.userSessionJwtIdPrefixKey = userSessionJwtIdPrefixKey;
const userSessionJwtIdKey = (userId, jwtid) => {
    return `${(0, exports.userSessionJwtIdPrefixKey)(userId)}:${jwtid}`;
};
exports.userSessionJwtIdKey = userSessionJwtIdKey;
const loginAttemptsKey = (userId) => `socialApp:users:${userId}:login:attempts`;
exports.loginAttemptsKey = loginAttemptsKey;
const loginBlockKey = (userId) => `socialApp:users:${userId}:login:block`;
exports.loginBlockKey = loginBlockKey;
const userSocketsKey = (userId) => {
    return `users:${userId}:sockets`;
};
exports.userSocketsKey = userSocketsKey;
