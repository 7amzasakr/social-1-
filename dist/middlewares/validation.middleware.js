"use strict";
// import type { RequestHandler } from "express";
// import type { ZodType } from "zod";
// import { BadRequestException } from "../utils/errorHandiling/error.class";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validation = void 0;
const error_class_1 = require("../utils/errorHandiling/error.class");
const validation = (schema) => {
    return (req, res, next) => {
        const errors = [];
        for (const key of Object.keys(schema)) {
            const result = schema[key].safeParse(req[key] ?? {});
            if (!result.success) {
                for (const issue of result.error.issues) {
                    errors.push({ key, path: issue.path, message: issue.message });
                }
                continue;
            }
            // req.query is a read-only getter in express 5
            if (key == "body") {
                req.body = result.data;
            }
        }
        if (errors.length) {
            throw new error_class_1.BadRequestException("validation error", errors);
        }
        next();
    };
};
exports.validation = validation;
