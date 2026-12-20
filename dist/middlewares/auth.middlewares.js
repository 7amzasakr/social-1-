"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.graphQlAuth = exports.auth = exports.decodeToken = exports.TokenEnum = void 0;
const config_1 = require("../config/config");
const user_model_1 = require("../DB/models/user.model");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const redis_connection_1 = require("../DB/redis.connection");
const redis_services_1 = require("../utils/redis.services");
const error_class_1 = require("../utils/errorHandiling/error.class");
var TokenEnum;
(function (TokenEnum) {
    TokenEnum[TokenEnum["access"] = 0] = "access";
    TokenEnum[TokenEnum["refresh"] = 1] = "refresh";
})(TokenEnum || (exports.TokenEnum = TokenEnum = {}));
const decodeToken = async ({ authorization, tokenType = TokenEnum.access }) => {
    if (!authorization || !authorization.startsWith("Bearer ")) {
        throw new error_class_1.UnAuthorizedException();
    }
    const token = authorization.split(" ")[1];
    if (!token) {
        throw new error_class_1.UnAuthorizedException();
    }
    const payload = jsonwebtoken_1.default.verify(token, tokenType == TokenEnum.access ?
        config_1.ACCESS_TOKEN_SECRET :
        config_1.REFRESH_TOKEN_SECRET);
    const user = await user_model_1.userModel.findById(payload._id);
    if (!user) {
        throw new error_class_1.NotFoundException();
    }
    if (!user.confirmedAt) {
        throw new error_class_1.NotFoundException("confirm your account");
    }
    const { jti } = payload;
    if (!jti) {
        throw new error_class_1.NotFoundException();
    }
    const redisJti = await redis_connection_1.redisClient.get((0, redis_services_1.userSessionJwtIdKey)(user._id, jti));
    if (!redisJti) {
        throw new error_class_1.NotFoundException();
    }
    return {
        user,
        jti
    };
};
exports.decodeToken = decodeToken;
const auth = async (req, res, next) => {
    const { authorization } = req.headers;
    const { jti, user } = await (0, exports.decodeToken)({ authorization, tokenType: TokenEnum.access });
    req.user = user;
    req.jti = jti;
    next();
};
exports.auth = auth;
const graphQlAuth = async (authorization) => {
    const { jti, user } = await (0, exports.decodeToken)({ authorization, tokenType: TokenEnum.access });
    return {
        jti, user
    };
};
exports.graphQlAuth = graphQlAuth;
