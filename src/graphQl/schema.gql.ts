import { GraphQLInt, GraphQLObjectType, GraphQLSchema, GraphQLString } from "graphql"

export const schema = new GraphQLSchema({
    query: new GraphQLObjectType({
        name: "Query",
        fields: {
            hello: {
                type: GraphQLString,
                resolve: () => "hello"
            },
            name: {
                type: GraphQLInt,
                resolve: () => 10
            }
        }
    }),
    mutation: new GraphQLObjectType({
        name: "Mutation",
        fields: {
            login: {
                type: GraphQLString,
                resolve: () => "hello from mutation"
            }
        }
    })
})
