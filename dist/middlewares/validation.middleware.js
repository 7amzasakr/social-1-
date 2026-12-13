"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validation = void 0;
const error_handel_1 = require("../utils/security/error.handel");
const validation = (schema) => {
    return (req, res, next) => {
        const result = schema.body.safeParse(req.body);
        if (!result.success) {
            return next(new error_handel_1.BadRequestException(result.error.issues
                .map((issue) => issue.message)
                .join(", ")));
        }
        req.body = result.data;
        return next();
    };
};
exports.validation = validation;
