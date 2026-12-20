"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sayHelloSchema = exports.sendFriendRequestSchema = exports.loginSchema = exports.signupSchema = void 0;
const zod_1 = __importDefault(require("zod"));
const user_types_1 = require("./user.types");
const validation_utils_1 = require("../../utils/validation/validation.utils");
exports.signupSchema = {
    body: zod_1.default.object({
        fullname: zod_1.default.string(),
        email: zod_1.default.email(),
        phone: zod_1.default.string().min(10).max(15),
        password: zod_1.default.string(),
        age: zod_1.default.number().optional(),
        gender: zod_1.default.enum(user_types_1.GenderEnum),
        userName: zod_1.default.string(),
        bio: zod_1.default.string().optional(),
        confirmPassword: zod_1.default.string()
    })
        .refine((arg) => arg.password == arg.confirmPassword, { error: "password missmatch",
        path: ["password", "confirmPassword"]
    }),
    // params:z.strictObject({
    //     name: z.number().optional()
    // })
};
//export type signupParams = z.infer<typeof signupScema.params>
exports.loginSchema = {
    body: zod_1.default.object({
        password: zod_1.default.string(),
        identifier: zod_1.default.string()
    })
};
exports.sendFriendRequestSchema = {
    body: zod_1.default.strictObject({
        to: (0, validation_utils_1.isObjectId)()
    })
};
exports.sayHelloSchema = zod_1.default.strictObject({
    name: zod_1.default.string().min(1)
});
