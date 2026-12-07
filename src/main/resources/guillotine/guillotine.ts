import type {DataFetchingEnvironment, Extensions, GraphQL} from '@enonic-types/guillotine';
import {fetchCityList} from '/lib/countries';

const appTypePrefix = app.name.replace(/\./g, '_') + '_';
const PERSON_DATA_TYPE = appTypePrefix + 'Person_Data';
const COUNTRY_DETAILS_TYPE = appTypePrefix + 'CountryDetails';

interface PersonData {
    country?: string;
}

export function extensions(graphQL: GraphQL): Extensions {
    return {
        types: {
            [COUNTRY_DETAILS_TYPE]: {
                description: 'The selected country and its cities from CountriesNow.',
                fields: {
                    country: {type: graphQL.GraphQLString},
                    cities: {type: graphQL.list(graphQL.GraphQLString)},
                },
            },
        },
        creationCallbacks: {
            [PERSON_DATA_TYPE]: params => {
                params.addFields({
                    countryDetails: {type: graphQL.reference(COUNTRY_DETAILS_TYPE)},
                });
            },
        },
        resolvers: {
            [PERSON_DATA_TYPE]: {
                countryDetails: (env: DataFetchingEnvironment<Record<string, never>, PersonData>) => {
                    const country = env.source.country;
                    return country ? {country, cities: fetchCityList(country)} : null;
                },
            },
        },
    };
}
