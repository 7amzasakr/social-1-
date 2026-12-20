"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.userMutation = exports.userQuery = void 0;
const graphql_1 = require("graphql");
const user_services_gql_1 = __importDefault(require("./user.services.gql"));
const user_types_gql_1 = require("./user.types.gql");
exports.userQuery = {
    profile: {
        type: user_types_gql_1.userType,
        resolve: user_services_gql_1.default.getProfile
    }
};
exports.userMutation = {
    test: {
        type: graphql_1.GraphQLString
    }
};
