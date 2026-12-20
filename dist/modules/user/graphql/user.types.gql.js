"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.userType = void 0;
const graphql_1 = require("graphql");
const user_types_1 = require("../user.types");
exports.userType = new graphql_1.GraphQLObjectType({
    name: "User",
    fields: {
        _id: { type: graphql_1.GraphQLID },
        firstName: { type: graphql_1.GraphQLString },
        lastName: { type: graphql_1.GraphQLString },
        gender: {
            type: new graphql_1.GraphQLEnumType({
                values: {
                    male: {
                        value: user_types_1.GenderEnum.male
                    },
                    female: {
                        value: user_types_1.GenderEnum.female
                    }
                },
                name: "GENDER"
            })
        }
    }
});
