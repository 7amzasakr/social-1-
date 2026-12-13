import type { RequestHandler } from "express";
import type { ZodType } from "zod";
import { BadRequestException } from "../utils/security/error.handel";

export const validation = (schema: { body: ZodType }): RequestHandler => {
    return (req, res, next) => {
        const result = schema.body.safeParse(req.body);

        if (!result.success) {
            return next(
                new BadRequestException(
                    result.error.issues
                        .map((issue) => issue.message)
                        .join(", ")
                )
            );
        }

        req.body = result.data;
        return next();
    };
};