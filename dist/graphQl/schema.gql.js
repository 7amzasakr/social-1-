"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.schema = void 0;
const graphql_1 = require("graphql");
exports.schema = new graphql_1.GraphQLSchema({
    query: new graphql_1.GraphQLObjectType({
        name: "Query",
        fields: {
            hello: {
                type: graphql_1.GraphQLString,
                resolve: () => "hello"
            },
            name: {
                type: graphql_1.GraphQLInt,
                resolve: () => 10
            }
        }
    }),
    mutation: new graphql_1.GraphQLObjectType({
        name: "Mutation",
        fields: {
            login: {
                type: graphql_1.GraphQLString,
                resolve: () => "hello from mutation"
            }
        }
    })
});
