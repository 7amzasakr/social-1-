import { GraphQLFieldConfig, GraphQLString, ThunkObjMap } from "graphql"
import userServiceGql from "./user.services.gql"
import { userType } from "./user.types.gql"



export const userQuery : ThunkObjMap<GraphQLFieldConfig<any,any,any>> = {
    profile : {
        type  :userType,
        resolve : userServiceGql.getProfile
    }
    
}

export const userMutation :  ThunkObjMap<GraphQLFieldConfig<any,any,any>> =  {
    test : {
        type : GraphQLString
    }
}