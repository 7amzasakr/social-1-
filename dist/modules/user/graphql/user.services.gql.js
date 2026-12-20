"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const auth_middlewares_1 = require("../../../middlewares/auth.middlewares");
class UserGQLServices {
    async getProfile(_, __, ctx) {
        const { authorization } = ctx;
        const { user } = await (0, auth_middlewares_1.graphQlAuth)(authorization);
        return user;
    }
}
exports.default = new UserGQLServices();
