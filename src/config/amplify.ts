import { Amplify } from 'aws-amplify'

const scheme = process.env.EXPO_PUBLIC_APP_SCHEME

Amplify.configure({
  Auth: {
    Cognito: {
      userPoolId: process.env.EXPO_PUBLIC_COGNITO_USER_POOL_ID!,
      userPoolClientId: process.env.EXPO_PUBLIC_COGNITO_CLIENT_ID!,
      loginWith: {
        email: true,
        oauth: {
          domain: process.env.EXPO_PUBLIC_COGNITO_DOMAIN!,
          scopes: ['openid', 'email', 'profile'],
          redirectSignIn: [`${scheme}://`],
          redirectSignOut: [`${scheme}://signout`],
          responseType: 'code',
        },
      },
    },
  },
})
