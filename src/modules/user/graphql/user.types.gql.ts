import { GraphQLEnumType, GraphQLID, GraphQLInt, GraphQLObjectType, GraphQLString } from "graphql";
import { GenderEnum } from "../user.types";

export const userType = new GraphQLObjectType({
    name : "User",
    fields : {
        _id : {type : GraphQLID},
        firstName : {type : GraphQLString},
        lastName : {type : GraphQLString},
        gender :{
            type  :new GraphQLEnumType({
                values : {
                    male : {
                        value : GenderEnum.male
                    },
                    female : {
                        value : GenderEnum.female
                    }
                },
                name : "GENDER"
            })
        }
    }
})