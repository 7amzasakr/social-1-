"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.isObjectId = void 0;
const mongoose_1 = require("mongoose");
const zod_1 = __importDefault(require("zod"));
const isObjectId = () => {
    return zod_1.default.string().refine((value) => (0, mongoose_1.isValidObjectId)(value), "in-valid id");
};
exports.isObjectId = isObjectId;
