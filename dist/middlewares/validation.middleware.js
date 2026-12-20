"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.graphQlValidation = exports.validation = void 0;
const error_class_1 = require("../utils/errorHandiling/error.class");
const graphql_1 = require("graphql");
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
const graphQlValidation = async (schema, args) => {
    const result = await schema.safeParse(args ?? {});
    if (!result.success) {
        throw new graphql_1.GraphQLError("validation error", {
            extensions: {
                status: 400,
                validationError: result.error.issues
            }
        });
    }
    // req.query is a read-only getter in express 5
};
exports.graphQlValidation = graphQlValidation;
